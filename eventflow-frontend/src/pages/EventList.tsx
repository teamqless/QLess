import { useState } from 'react'
import { Search } from 'lucide-react'
import { NewEvent, State, Title } from '@/components/ui/Kit'
import { useEvents } from '@/hooks/useEvents'
import EventCard from '@/components/events/EventCard'
export default function EventList() {
  const [query, search] = useState(''),
    [status, filter] = useState('All')
  const { data, error, refetch } = useEvents()
  const results = data?.filter(
    (e) =>
      (status === 'All' || status.toLowerCase() === e.status) &&
      [e.title, e.venue].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <>
      <Title title="Events" subtitle="Manage registration, passes and attendance">
        <NewEvent />
      </Title>
      <section className="panel stack">
        <div className="spread">
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Find events"
              placeholder="Search title or venue"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="tabs">
            {['All', 'Published', 'Draft', 'Closed', 'Completed'].map((s) => (
              <button key={s} aria-pressed={status === s} onClick={() => filter(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
        {!results ? (
          <State error={error} retry={() => refetch()} />
        ) : results.length ? (
          <div className="list">
            {results.map((e) => (
              <EventCard event={e} key={e.id} />
            ))}
          </div>
        ) : (
          <p>{data?.length ? 'No events match these filters.' : 'You haven’t created an event yet.'}</p>
        )}
      </section>
    </>
  )
}
