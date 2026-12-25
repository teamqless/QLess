import Public from '@/components/layout/AuthLayout'
import { Link } from 'react-router-dom'
export default function NotFound() {
  return (
    <Public>
      <div className="center stack">
        <span className="kicker">404</span>
        <h1>Page not found</h1>
        <p>Check the link you received or ask your organizer for an updated one.</p>
        <Link to="/">Return to QLess</Link>
      </div>
    </Public>
  )
}
