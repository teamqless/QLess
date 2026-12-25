import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight } from 'lucide-react'
import type { Event } from '@/types'
import { Status, CopyButton, date } from '@/components/ui/Kit'
export default function EventCard({ event, compact = false }: { event: Event; compact?: boolean }) {
  const d = event.event_date ? new Date(event.event_date) : null
  return (
    <article className="entry">
      <div className="stamp">
        {d ? (
          <>
            <b>{d.toLocaleString('en-IN', { day: '2-digit', timeZone: 'Asia/Kolkata' })}</b>
            {d.toLocaleString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' })}
          </>
        ) : (
          <CalendarDays />
        )}
      </div>
      <div className="grow">
        <Link to={'/events/' + event.id}>{event.title}</Link>
        <small>
          {date(event.event_date)}
          {event.venue && ' · ' + event.venue}
        </small>
      </div>
      <Status value={event.status} />
      {!compact && (
        <div className="row">
          <small>{event.entry_fee ? '₹' + event.entry_fee : 'Free'}</small>
          {event.status === 'published' && event.registration_type !== 'sheet' && (
            <CopyButton value={location.origin + '/register/' + event.slug}>Copy link</CopyButton>
          )}
          <Link className="btn" to={'/events/' + event.id}>
            Manage
            <ChevronRight />
          </Link>
        </div>
      )}
    </article>
  )
}
