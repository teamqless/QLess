-- Apply once after schema.sql, including on existing installations.
begin;
alter table registrations add column payment_ref text, add column proof_matches boolean,
  add column review_note text;
alter table events add column feedback_url text;
create unique index paid_reference on registrations(club_id,payment_ref)
  where status='approved' and payment_ref is not null;
create index payment_lookup on registrations(club_id,payment_ref);

create table event_mail (
  registration_id uuid references registrations on delete cascade,
  kind text check(kind in ('pass','feedback')),
  attempts int not null default 0,
  available_at timestamptz default now(),
  sent_at timestamptz,
  primary key(registration_id,kind)
);
alter table event_mail enable row level security;

-- Enqueue in the same transaction as approval, including free native events.
create function queue_native_pass() returns trigger language plpgsql as $$
begin
  if new.status='approved' and exists(select 1 from events where id=new.event_id and registration_type='native') then
    insert into event_mail(registration_id,kind) values(new.id,'pass') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger queue_pass after insert or update of status on registrations
  for each row execute function queue_native_pass();

create function reconcile_event(eid uuid, cid uuid, credits jsonb) returns int
language plpgsql as $$
declare e events; r registrations; reason text; n int := 0; used int;
begin
  perform 1 from clubs where id=cid for update;
  select * into strict e from events where id=eid and club_id=cid and entry_fee>0
    and status in ('published','closed') for update;
  select count(*) into used from registrations where event_id=eid and status='approved';
  for r in select * from registrations where event_id=eid and club_id=cid and status='pending'
      order by created_at,id for update loop
    reason := case
      when r.payment_ref is null then 'Missing transaction ID'
      when exists(select 1 from registrations x where x.club_id=cid and x.payment_ref=r.payment_ref
        and x.id<>r.id and x.status<>'rejected') then 'Duplicate payment claim'
      when not (credits ? r.payment_ref) then 'No matching credit'
      when credits->>r.payment_ref is null then 'Ambiguous statement reference'
      when (credits->>r.payment_ref)::bigint <> e.entry_fee::bigint*100 then 'Credit differs from fee'
      when r.proof_matches is not true then 'Check screenshot ID and amount'
      when used>=e.capacity then 'Capacity reached'
      else null end;
    if reason is null then
      update registrations set status='approved',payment_status='paid',approved_at=now(),
        review_note='Bank and screenshot matched' where id=r.id;
      insert into event_mail(registration_id,kind) values(r.id,'pass') on conflict do nothing;
      used:=used+1; n:=n+1;
    else
      update registrations set review_note=reason where id=r.id;
    end if;
  end loop;
  return n;
end $$;

create function admit_pass(eid uuid,cid uuid,rid uuid,vid uuid,pass text) returns jsonb
language plpgsql as $$
declare q qr_codes; r registrations; outcome text;
begin
  perform 1 from events where id=eid and club_id=cid and status in ('published','closed') for share;
  if not found or not exists(select 1 from volunteers where id=vid and club_id=cid
      and is_active and (event_id is null or event_id=eid)) then
    return jsonb_build_object('result','invalid','message','Event or volunteer inactive');
  end if;
  select * into q from qr_codes where registration_id=rid and event_id=eid and token=pass for update;
  if not found then return jsonb_build_object('result','invalid','message','Unknown pass'); end if;
  select * into strict r from registrations where id=rid and event_id=eid and club_id=cid;
  if r.status<>'approved' then outcome:='rejected';
  elsif q.scanned_at is not null then outcome:='already_scanned';
  else
    outcome:='success';
    update qr_codes set scanned_at=clock_timestamp(),scanned_by=vid where id=q.id returning * into q;
  end if;
  insert into scan_logs(qr_code_id,event_id,registration_id,volunteer_id,result,scanned_at)
    values(q.id,eid,rid,vid,outcome,case when outcome='success' then q.scanned_at else clock_timestamp() end);
  return jsonb_build_object('result',outcome,'scanned_at',q.scanned_at,
    'attendee',jsonb_build_object('name',r.attendee_name,'email',r.attendee_email),
    'message',case outcome when 'success' then 'Entry granted' when 'already_scanned' then 'Already checked in' else 'Registration not approved' end);
end $$;

create function finish_event(eid uuid,cid uuid,link text) returns int
language plpgsql as $$
declare n int;
begin
  update events set status='completed',feedback_url=link where id=eid and club_id=cid and status in ('published','closed');
  if not found then raise exception 'Inactive event'; end if;
  insert into event_mail(registration_id,kind)
    select registration_id,'feedback' from qr_codes where event_id=eid and scanned_at is not null
    on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

create function claim_mail() returns setof event_mail language sql as $$
  update event_mail set attempts=attempts+1,available_at=now()+interval '10 minutes'
  where (registration_id,kind) in (
    select registration_id,kind from event_mail where sent_at is null and attempts<5 and available_at<=now()
    order by available_at limit 1 for update skip locked
  ) returning *;
$$;
revoke execute on function reconcile_event,admit_pass,finish_event,claim_mail from public,anon,authenticated;
grant execute on function reconcile_event,admit_pass,finish_event,claim_mail to service_role;
grant all on event_mail to service_role;
commit;
