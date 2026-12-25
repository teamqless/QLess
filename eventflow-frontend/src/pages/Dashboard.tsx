import { Link } from 'react-router-dom'
import { useDashboard } from '@/hooks/useDashboard'
import { NewEvent, Stats, Status, Title, State, Timeline, date } from '@/components/ui/Kit'
import EventCard from '@/components/events/EventCard'
export default function Dashboard() {
  const { data, error, refetch } = useDashboard()
  if (!data) return <State error={error} retry={() => refetch()} />
  const { stats: s, recent_events: events, recent_registrations: people } = data
  return (
    <>
      <Title title="Overview" subtitle="Your club’s events and registrations">
        <NewEvent />
      </Title>
      <Stats
        items={{
          Events: s.total_events,
          Published: s.live_events,
          Registrations: s.total_registrations,
          'Awaiting review': s.pending_approvals,
        }}
      />
      <div className="split">
        <div className="stack">
          <section className="panel stack">
            <div className="spread">
              <h2>Recent events</h2>
              <Link to="/events">All events</Link>
            </div>
            <div className="list">
              {events.map((e) => (
                <EventCard key={e.id} event={e} compact />
              ))}
              {!events.length && <p>Create an event to start collecting registrations.</p>}
            </div>
          </section>
          <Timeline values={data.timeline} />
        </div>
        <section className="panel stack">
          <h2>Latest registrations</h2>
          <div className="row">
            <span className="status approved">{s.approved} approved</span>
            <span className="status rejected">{s.rejected} rejected</span>
          </div>
          <div className="list">
            {people.map((r) => (
              <div className="entry" key={r.id}>
                <div className="grow">
                  <strong>{r.attendee_name}</strong>
                  <small>
                    {r.events?.title} · {date(r.created_at, false)}
                  </small>
                </div>
                <Status value={r.status} />
              </div>
            ))}
            {!people.length && <p>No registrations yet.</p>}
          </div>
        </section>
      </div>
    </>
  )
}
