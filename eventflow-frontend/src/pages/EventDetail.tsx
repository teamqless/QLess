import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Download, ScanLine } from 'lucide-react'
import { useEvent, usePublishEvent } from '@/hooks/useEvents'
import { exportCSV, useEventAnalytics } from '@/hooks/useDashboard'
import { useBulkSendQR } from '@/hooks/useRegistrations'
import { useEventSocket } from '@/hooks/useSocket'
import { Status, State, Stats, Title, Timeline, CopyButton, date, message } from '@/components/ui/Kit'
import RegistrationTable from '@/components/registrations/RegistrationTable'
import EventOperations from '@/components/events/EventOperations'
import type { ScanResponse } from '@/types'
export default function EventDetail() {
  const { id = '' } = useParams()
  return <Detail key={id} id={id} />
}
function Detail({ id }: { id: string }) {
  const { data, error, refetch } = useEvent(id),
    analytics = useEventAnalytics(id),
    publish = usePublishEvent(id),
    bulk = useBulkSendQR(id)
  const [tools, expand] = useState(false)
  const [tab, show] = useState('Attendees'),
    [recent, record] = useState<ScanResponse[]>([])
  const cache = useQueryClient()
  function refresh() {
    for (const key of ['events', 'dashboard', 'registrations'])
      cache.invalidateQueries({ queryKey: [key, id] })
  }
  useEventSocket({
    eventId: id,
    onNewRegistration: refresh,
    onScanResult: (scan) => {
      if (scan.result === 'success') {
        record((rows) => [scan, ...rows].slice(0, 10))
        cache.setQueryData(
          ['events', id],
          (old: typeof data) =>
            old && { ...old, stats: { ...old.stats, scanned: old.stats.scanned + 1 } },
        )
        cache.invalidateQueries({ queryKey: ['registrations', id] })
      }
    },
    onLiveStats: (s) =>
      cache.setQueryData(
        ['events', id],
        (old: typeof data) =>
          old && { ...old, stats: { ...old.stats, scanned: s.scanned_in, approved: s.total_approved } },
      ),
  })
  if (!data) return <State error={error} retry={() => refetch()} />
  const { event, stats } = data,
    live = event.status === 'published',
    done = event.status === 'completed'
  const url = location.origin + '/register/' + event.slug
  return (
    <>
      <div className="spread">
        <Link to="/events">← All events</Link>
        <Status value={event.status} />
      </div>
      <Title
        title={event.title}
        subtitle={[
          date(event.event_date),
          event.venue,
          event.entry_fee ? '₹' + event.entry_fee : 'Free entry',
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        {live && (
          <button
            aria-expanded={tools}
            aria-controls="event-actions"
            className="toggle"
            onClick={() => expand(!tools)}
          >
            Links & actions
          </button>
        )}
      </Title>
      <div id="event-actions" className={'row actions ' + (!live || tools ? 'expanded' : '')}>
        <button onClick={() => exportCSV(id, event.title).catch((e) => toast.error(message(e)))}>
          <Download />
          Export CSV
        </button>
        {!done && (
          <button
            className={live ? '' : 'primary'}
            disabled={publish.isPending}
            onClick={() => {
              if (!live || confirm('Unpublish this event and pause scanning?'))
                publish.mutate(undefined, { onError: (e) => toast.error(message(e)) })
            }}
          >
            {live ? 'Unpublish' : 'Publish event'}
          </button>
        )}
        {live && (
          <div className="row">
            {event.registration_type === 'sheet' ? (
              <Link className="btn primary" to={'/import?event=' + id}>
                Import responses
              </Link>
            ) : (
              <>
                <CopyButton value={url}>Registration link</CopyButton>
                <a href={url} target="_blank" rel="noreferrer">
                  View form
                </a>
              </>
            )}
            <Link className="btn" to={'/scanner/login?event=' + id}>
              <ScanLine />
              Scanner
            </Link>
            <CopyButton value={location.origin + '/scanner/login?event=' + id}>
              Volunteer link
            </CopyButton>
          </div>
        )}
      </div>
      <Stats
        items={{
          Registered: stats.total,
          Pending: stats.pending,
          Approved: stats.approved,
          'Checked in': stats.scanned,
        }}
      />
      <div className="tabs sections">
        {['Attendees', 'Payments & email', 'Attendance', 'Event details'].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => show(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Attendees' && <RegistrationTable event={event} />}
      <div hidden={tab !== 'Payments & email'}>
        <div className="stack">
          {event.status === 'draft' ? (
            <p>Publish your event to start receiving registrations.</p>
          ) : (
            <EventOperations event={event} />
          )}
          {!done && event.status !== 'draft' && (
            <div>
              <button
                disabled={bulk.isPending}
                onClick={() =>
                  bulk.mutate(undefined, {
                    onSuccess: (d) => toast.success(d.message),
                    onError: (e) => toast.error(message(e)),
                  })
                }
              >
                Send pending QR passes
              </button>
            </div>
          )}
        </div>
      </div>
      {tab === 'Attendance' && (
        <>
          <section className="panel stack">
            <div className="spread">
              <h2>Live arrivals</h2>
              <strong>
                {stats.scanned} of {stats.approved} approved
              </strong>
            </div>
            <progress
              aria-label="Check-in progress"
              style={{ width: '100%', accentColor: 'var(--primary)' }}
              value={stats.scanned}
              max={stats.approved || 1}
            />
            {!recent.length && (
              <p>
                New scans appear here while this page is open. Earlier entries are in Attendees and the
                CSV export.
              </p>
            )}
            {recent.map((r) => (
              <div className="spread" key={r.scanned_at}>
                {r.attendee?.name}
                <small>
                  {new Date(r.scanned_at!).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                </small>
              </div>
            ))}
          </section>
          {analytics.data && <Timeline values={analytics.data.timeline} />}
        </>
      )}
      {tab === 'Event details' && (
        <section className="panel stack">
          {event.banner_url && <img className="cover" alt="" src={event.banner_url} />}
          <h2>{event.title}</h2>
          <p>{event.description}</p>
          <p>Capacity · {event.capacity || 'Unlimited'}</p>
          <p>
            Registration deadline ·{' '}
            {event.registration_deadline ? date(event.registration_deadline) : 'None'}
          </p>
          <h3>Registration form</h3>
          {event.form_fields.map((f) => (
            <p key={f.id}>
              {f.label} {f.required ? '*' : ''}
            </p>
          ))}
        </section>
      )}
    </>
  )
}
