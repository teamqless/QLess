import Public from '@/components/layout/AuthLayout'
import { Link } from 'react-router-dom'
export default function Signup() {
  return (
    <Public>
      <div className="center panel stack">
        <span className="kicker">Club access</span>
        <h1>Bring your club to QLess</h1>
        <p>
          Ask the team to create a club account. Include your college, club name and the email address
          your organizers will use.
        </p>
        <a className="btn primary" href="mailto:team.qless@gmail.com?subject=Club%20access">
          Email team.qless@gmail.com
        </a>
        <a href="tel:+919129484479">Call +91 91294 84479</a>
        <Link className="line" to="/login">
          Already have access? Sign in
        </Link>
      </div>
    </Public>
  )
}
