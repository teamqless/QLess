import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ScanLine } from 'lucide-react'
import Public from '@/components/layout/AuthLayout'
import { Continue, Notice } from '@/components/ui/Kit'
import { useVolunteerLogin } from '@/hooks/useScanner'
export default function ScannerLogin() {
  const [params] = useSearchParams(),
    navigate = useNavigate(),
    login = useVolunteerLogin()
  const [eventId, setEvent] = useState(params.get('event') || '')
  const [pin, code] = useState('')
  return (
    <Public>
      <form
        className="center panel stack"
        style={{ maxWidth: 480 }}
        onSubmit={(e) => {
          e.preventDefault()
          login.mutate(
            { event_id: eventId, access_code: pin },
            {
              onSuccess: (data) => {
                localStorage.setItem('scanner_event_id', data.event.id)
                localStorage.setItem('scanner_event_name', data.event.title)
                navigate('/scanner/' + data.event.id, { replace: true })
              },
            },
          )
        }}
      >
        <div className="kicker">
          <ScanLine />
          Volunteer access
        </div>
        <h1>Gate scanner</h1>
        <p>
          Open your organizer’s scanner link or enter the event ID. Allow camera access when prompted.
        </p>
        <label>
          Event ID
          <input
            value={eventId}
            onChange={(e) => setEvent(e.target.value.trim())}
            required
            autoComplete="off"
          />
        </label>
        <label>
          Volunteer code
          <input
            className="passcode"
            type="password"
            placeholder="••••"
            value={pin}
            onChange={(e) => code(e.target.value.replace(/\D/g, '').slice(0, 4))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{4}"
            required
          />
        </label>
        <Notice error={login.error} />
        <Continue busy={login.isPending}>Open scanner</Continue>
      </form>
    </Public>
  )
}
