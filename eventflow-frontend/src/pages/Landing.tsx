import { Link } from 'react-router-dom'
import { ArrowRight, ScanLine, ArrowDown, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { isAuthenticated, isAdminAuthenticated } from '@/lib/auth'
import { Logo } from '@/components/ui/Kit'
import Tickets from '@/components/Tickets'

const steps = [
  [
    'Open registration',
    'Set the date, venue and fee. Choose what to ask students, then share one link. For free events, you can also import a Google Sheet.',
  ],
  [
    'Check payments',
    'Upload a CSV of incoming payments. QLess compares the bank reference and amount with each student’s submission and screenshot. Review anything that doesn’t match.',
  ],
  [
    'Scan passes at the gate',
    'Approved students get a QR pass by email. Give each volunteer a code and a scanner link. Each pass records one entry, even with several gates open.',
  ],
  [
    'Follow up',
    'Export the attendance list with entry times. When you close the event, email a feedback form to the students who came.',
  ],
]
export default function Landing() {
  const [open, setOpen] = useState(false)
  const workspace = isAuthenticated()
    ? '/dashboard'
    : isAdminAuthenticated()
      ? '/admin/dashboard'
      : '/login'
  return (
    <div className="paper">
      <header className="mast">
        <div className="wrap spread">
          <Logo />
          <button
            className="toggle"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav className={open ? 'open' : ''} onClick={() => setOpen(false)}>
            <a href="#workflow">How it works</a>
            <a href="#help">FAQs</a>
            <Link to="/scanner/login">
              <ScanLine />
              Gate scanner
            </Link>
            <Link className="btn outline" to={workspace}>
              {workspace === '/login' ? 'Sign in' : 'Workspace'}
              <ArrowRight />
            </Link>
          </nav>
        </div>
      </header>
      <main id="main">
        <section className="wrap hero">
          <div>
            <div className="kicker">
              <i /> Event management for college clubs
            </div>
            <h1>
              Campus events,
              <br />
              <em>minus the queue.</em>
            </h1>
            <p>
              Collect registrations, match payments and check students in with a QR scan. One place for
              your club to run the whole event.
            </p>
            <div className="row">
              <Link className="btn primary" to={workspace}>
                {workspace === '/login' ? 'Organizer sign in' : 'Open workspace'}
                <ArrowRight />
              </Link>
              <a className="btn quiet" href="#workflow">
                How it works
                <ArrowDown />
              </a>
            </div>
          </div>
          <Tickets />
        </section>
        <section id="workflow" className="blue">
          <div className="wrap editorial">
            <div>
              <span className="kicker">How it works</span>
              <h2>
                From sign-up
                <br />
                to showtime.
              </h2>
            </div>
            <div>
              {steps.map(([title, copy], i) => (
                <details key={title} open={i === 0}>
                  <summary>
                    <span>0{i + 1}</span>
                    {title}
                  </summary>
                  <p>{copy}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap editorial" id="help">
          <h2>Common questions</h2>
          <div>
            <details>
              <summary>How do I register as a student?</summary>
              <p>
                Open the registration link shared by your club. Use an email you can access on event day.
                You don’t need a QLess account.
              </p>
            </details>
            <details>
              <summary>Where do volunteers sign in?</summary>
              <p>
                Use the scanner link from your organizer or{' '}
                <Link to="/scanner/login">enter the event ID</Link> and your four-digit code.
              </p>
            </details>
            <details>
              <summary>How does my club get access?</summary>
              <p>
                Accounts are issued by an administrator. <Link to="/signup">Contact the team</Link> with
                your club name and college.
              </p>
            </details>
          </div>
        </section>
      </main>
      <footer className="wrap spread">
        <Logo />
        <div className="row">
          <Link to="/pricing">Club plans</Link>
          <Link to="/signup">Contact</Link>
          <Link to="/admin/login">Administrator</Link>
        </div>
      </footer>
    </div>
  )
}
