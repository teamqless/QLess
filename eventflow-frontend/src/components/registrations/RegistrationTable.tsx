import { useState } from 'react'
import { Search, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import {
  useRegistrations,
  useApproveRegistration,
  useRejectRegistration,
  useResendQR,
} from '@/hooks/useRegistrations'
import type { Event, Registration, RegistrationStatus } from '@/types'
import { State, Status, Modal, date, message } from '@/components/ui/Kit'
export default function RegistrationTable({ event }: { event: Event }) {
  const [status, setStatus] = useState<RegistrationStatus>(),
    [search, find] = useState(''),
    [selected, select] = useState<Registration>(),
    [reason, setReason] = useState(''),
    [rejecting, ask] = useState(false)
  const id = event.id,
    cache = useQueryClient()
  const query = useRegistrations(id, status, search.trim() || undefined)
  const approve = useApproveRegistration(id),
    reject = useRejectRegistration(id),
    resend = useResendQR()
  const busy = approve.isPending || reject.isPending || resend.isPending
  function close() {
    select(undefined)
    ask(false)
    setReason('')
  }
  async function run(task: () => Promise<any>) {
    try {
      const response = await task()
      toast.success(response.message)
      close()
      for (const key of ['events', 'registrations', 'dashboard', 'event-mail'])
        cache.invalidateQueries({ queryKey: [key] })
    } catch (err) {
      toast.error(message(err))
    }
  }
  return (
    <section className="panel stack">
      <div className="spread filters">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Search attendees"
            placeholder="Student name or email"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        <button aria-label="Refresh" onClick={() => query.refetch()} disabled={query.isFetching}>
          <RefreshCw />
          <span>Refresh</span>
        </button>
      </div>
      <div className="tabs filters">
        {([undefined, 'pending', 'approved', 'rejected'] as const).map((s) => (
          <button key={s || 'all'} aria-pressed={s === status} onClick={() => setStatus(s)}>
            {s ? s[0].toUpperCase() + s.slice(1) : 'All'}
          </button>
        ))}
      </div>
      {!query.data ? (
        <State error={query.error} retry={() => query.refetch()} />
      ) : !query.data.length ? (
        <p>{search || status ? 'No registrations match.' : 'No registrations yet.'}</p>
      ) : (
        <div className="list">
          {query.data.map((r) => {
            const qr = r.qr_codes?.[0]
            return (
              <article className="entry" key={r.id}>
                <div className="grow">
                  <strong>{r.attendee_name}</strong>
                  <small>{r.attendee_email}</small>
                </div>
                <div className="grow">
                  <Status value={r.status} />
                  <small>
                    {r.payment_ref} {r.review_note || r.rejection_reason || r.payment_status}
                  </small>
                </div>
                <div className="grow">
                  <small>
                    {qr?.scanned_at
                      ? 'Entered ' + date(qr.scanned_at) + ' IST'
                      : qr?.email_sent
                        ? 'Pass emailed'
                        : r.status === 'approved'
                          ? 'Pass pending'
                          : 'Registered ' + date(r.created_at, false)}
                  </small>
                </div>
                <button onClick={() => select(r)}>
                  {r.status === 'pending' ? 'Review' : 'Details'}
                </button>
              </article>
            )
          })}
        </div>
      )}
      {selected && (
        <Modal title={selected.attendee_name} close={close}>
          <div className="spread">
            <Status value={selected.status} />
            <small>Registered {date(selected.created_at)} IST</small>
          </div>
          <dl className="list">
            {Object.entries(selected.form_data).map(([k, v]) => (
              <div className="entry" key={k}>
                <dt className="grow">{event.form_fields.find((f) => f.id === k)?.label || k}</dt>
                <dd>{String(v)}</dd>
              </div>
            ))}
          </dl>
          {selected.payment_ref && (
            <strong>
              Reference {selected.payment_ref} · ₹{event.entry_fee}
            </strong>
          )}
          {selected.review_note && <p>{selected.review_note}</p>}
          {selected.payment_screenshot_url && (
            <a href={selected.payment_screenshot_url} target="_blank" rel="noreferrer">
              <img src={selected.payment_screenshot_url} alt="Open payment proof" />
            </a>
          )}
          {selected.rejection_reason && <p>{selected.rejection_reason}</p>}
          {event.status !== 'completed' &&
          selected.status === 'approved' &&
          selected.qr_codes?.length ? (
            <button disabled={busy} onClick={() => run(() => resend.mutateAsync(selected.id))}>
              Resend QR pass
            </button>
          ) : null}
          {event.status !== 'completed' &&
            selected.status === 'pending' &&
            (rejecting ? (
              <>
                <label>
                  Reason for rejection
                  <textarea value={reason} onChange={(e) => setReason(e.target.value)} />
                </label>
                <div className="spread">
                  <button onClick={() => ask(false)}>Cancel</button>
                  <button
                    disabled={busy}
                    className="danger"
                    onClick={() => run(() => reject.mutateAsync({ id: selected.id, reason }))}
                  >
                    Confirm rejection
                  </button>
                </div>
              </>
            ) : (
              <>
                {event.entry_fee > 0 && (
                  <p className="warning">
                    Manual approval skips the automated check. Verify the credit and receipt first.
                  </p>
                )}
                <div className="spread">
                  <button className="danger" disabled={busy} onClick={() => ask(true)}>
                    Reject
                  </button>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => run(() => approve.mutateAsync(selected.id))}
                  >
                    Approve and email pass
                  </button>
                </div>
              </>
            ))}
        </Modal>
      )}
    </section>
  )
}
