import { Link, useLocation } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import Public from '@/components/layout/AuthLayout'
export default function RegisterSuccess() {
  const { state } = useLocation()
  return (
    <Public>
      <section className="center panel stack">
        <MailCheck size={40} color="var(--primary)" />
        <span className="kicker">{state?.title || 'Registration'}</span>
        <h1>Registration received</h1>
        <p>
          {state?.approved
            ? 'Your entry pass is queued for email.'
            : 'Once your organizer confirms your registration, you’ll receive an entry pass by email.'}
        </p>
        <div className="line stack compact">
          <h2>At the gate</h2>
          <p>
            Save the QR image to your phone and show it to a volunteer. Your pass works once, so keep it
            private.
          </p>
        </div>
        <Link to="/">Return to QLess</Link>
      </section>
    </Public>
  )
}
