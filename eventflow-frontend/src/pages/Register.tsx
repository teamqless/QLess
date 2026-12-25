import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { CalendarDays, MapPin } from 'lucide-react'
import Public from '@/components/layout/AuthLayout'
import { State, Notice, Continue, date } from '@/components/ui/Kit'
import { usePublicEvent } from '@/hooks/useEvents'
import { useSubmitRegistration } from '@/hooks/useRegistrations'
import DynamicForm from '@/components/registrations/DynamicForm'
import PaymentUpload from '@/components/registrations/PaymentUpload'
export default function Register() {
  const { slug = '' } = useParams(),
    navigate = useNavigate()
  const { data: event, error, refetch } = usePublicEvent(slug)
  const [proof, setProof] = useState('')
  const submit = useSubmitRegistration(slug)
  if (!event)
    return (
      <Public>
        <State error={error} retry={() => refetch()} />
      </Public>
    )
  const paid = event.entry_fee > 0
  return (
    <Public>
      <div className="pair" style={{ alignItems: 'start' }}>
        <section className="stack">
          {event.banner_url && <img className="cover" src={event.banner_url} alt="" />}
          <div className="kicker">
            {event.clubs?.logo_url && <img alt="" width="40" src={event.clubs.logo_url} />}
            {event.clubs?.name || 'Campus event'}
          </div>
          <h1>{event.title}</h1>
          <strong className="row">
            <CalendarDays />
            {date(event.event_date)} {event.event_date && 'IST'}
          </strong>
          {event.venue && (
            <strong className="row">
              <MapPin />
              {event.venue}
            </strong>
          )}
          {event.description && <p style={{ whiteSpace: 'pre-line' }}>{event.description}</p>}
          <div className="spread line">
            <strong>{paid ? '₹' + event.entry_fee : 'Free entry'}</strong>
            {event.registration_deadline && (
              <small>Register by {date(event.registration_deadline)} IST</small>
            )}
          </div>
        </section>
        {event.registration_type === 'sheet' ? (
          <p className="panel">
            Use the registration form shared by {event.clubs?.name || 'your organizer'}.
          </p>
        ) : (
          <form
            className="panel stack"
            style={{ borderTop: '5px solid ' + event.theme_color }}
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget),
                answers: Record<string, string> = {}
              for (const f of event.form_fields)
                answers[f.id] = String(form.get(f.id) ?? (f.type === 'checkbox' ? 'false' : '')).trim()
              submit.mutate(
                {
                  form_data: answers,
                  payment_ref: String(form.get('payment_ref') || ''),
                  payment_screenshot_url: proof || undefined,
                },
                {
                  onSuccess: (data) =>
                    navigate('/register/' + slug + '/success', {
                      state: { title: event.title, approved: data.auto_approved },
                      replace: true,
                    }),
                },
              )
            }}
          >
            <h2>Register for this event</h2>
            <small>Fields marked * are required. Your QR pass will go to your email.</small>
            <DynamicForm fields={event.form_fields} />
            {paid && <PaymentUpload fee={event.entry_fee} onChange={setProof} />}
            <Notice error={submit.error} />
            {paid && !proof ? (
              <button disabled>Upload proof to continue</button>
            ) : (
              <Continue busy={submit.isPending}>Submit registration</Continue>
            )}
            {submit.isPending && paid && (
              <p role="status">Reading your receipt. Please keep this page open.</p>
            )}
          </form>
        )}
      </div>
    </Public>
  )
}
