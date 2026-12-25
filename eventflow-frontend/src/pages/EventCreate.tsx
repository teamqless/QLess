import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCreateEvent } from '@/hooks/useEvents'
import { Title, Continue, Notice, date } from '@/components/ui/Kit'
import FormBuilder, { fixed } from '@/components/events/FormBuilder'
import DynamicForm from '@/components/registrations/DynamicForm'
import type { FormField } from '@/types'
const steps = ['Details', 'Registration', 'Review']
export default function EventCreate() {
  const [step, go] = useState(0),
    [fields, setFields] = useState<FormField[]>([])
  const [info, set] = useState({
    title: '',
    description: '',
    event_date: '',
    registration_deadline: '',
    venue: '',
    entry_fee: '0',
    capacity: '',
    banner_url: '',
    theme_color: '#2346bf',
    sheet_url: '',
  })
  const [sheet, choose] = useState(false),
    [error, report] = useState('')
  const save = useCreateEvent(),
    navigate = useNavigate()
  const paid = +info.entry_fee > 0,
    external = !paid && sheet
  const questions = [
    ...fixed,
    ...fields.map((f) => ({ ...f, options: f.options?.map((o) => o.trim()).filter(Boolean) })),
  ]
  const input = (name: keyof typeof info) => ({
    value: info[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set({ ...info, [name]: e.target.value }),
  })
  function move(i: number) {
    report('')
    save.reset()
    go(i)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <Title title="Create event">
        <Link to="/events">Cancel</Link>
      </Title>
      <ol className="progress">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>
      <div className="split">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (info.title.trim().length < 2)
              return report('Enter at least two characters for the event name.')
            if (
              step === 1 &&
              !external &&
              questions.some((f) => !f.label.trim() || (f.type === 'select' && !f.options?.length))
            )
              return report('Complete each question and its choices.')
            if (step < 2) return move(step + 1)
            save.mutate(
              {
                ...info,
                title: info.title.trim(),
                event_date: info.event_date ? new Date(info.event_date).toISOString() : undefined,
                registration_deadline: info.registration_deadline
                  ? new Date(info.registration_deadline).toISOString()
                  : undefined,
                capacity: +info.capacity || undefined,
                entry_fee: +info.entry_fee,
                registration_type: external ? 'sheet' : 'native',
                form_fields: external ? [] : questions,
                sheet_url: external ? info.sheet_url : '',
              },
              { onSuccess: (r) => navigate('/events/' + r.id) },
            )
          }}
        >
          {step === 0 ? (
            <>
              <label>
                Event name
                <input required minLength={2} {...input('title')} />
              </label>
              <label>
                Description
                <textarea
                  {...input('description')}
                  placeholder="What should students know? Include payment instructions for paid events."
                />
              </label>
              <label>
                Venue
                <input {...input('venue')} />
              </label>
              <div className="pair">
                <label>
                  Event date and time
                  <input type="datetime-local" {...input('event_date')} />
                </label>
                <label>
                  Registration closes
                  <input type="datetime-local" {...input('registration_deadline')} />
                </label>
              </div>
              <div className="pair">
                <label>
                  Capacity
                  <input type="number" min={1} placeholder="Unlimited" {...input('capacity')} />
                </label>
                <label>
                  Fee in rupees
                  <input type="number" min={0} required {...input('entry_fee')} />
                </label>
              </div>
              <div className="pair">
                <label>
                  Banner URL
                  <input type="url" placeholder="https://" {...input('banner_url')} />
                </label>
                <label>
                  Event accent
                  <input type="color" {...input('theme_color')} />
                </label>
              </div>
            </>
          ) : step === 1 ? (
            <>
              <label>
                Registration method
                <select
                  value={external ? 'sheet' : 'native'}
                  onChange={(e) => choose(e.target.value === 'sheet')}
                >
                  <option value="native">QLess registration form</option>
                  <option value="sheet" disabled={paid}>
                    Google Sheets · free events only
                  </option>
                </select>
              </label>
              {external ? (
                <label>
                  Google Sheet URL
                  <input type="url" required {...input('sheet_url')} />
                  <small>
                    Share your own Google Form with students. Import the linked sheet after publishing.
                  </small>
                </label>
              ) : (
                <FormBuilder value={fields} onChange={setFields} />
              )}
            </>
          ) : (
            <>
              <h2>{external ? 'Sheet import' : 'Student form preview'}</h2>
              {external ? (
                <p>{info.sheet_url}</p>
              ) : (
                <fieldset disabled className="stack">
                  <DynamicForm fields={questions} />
                  {paid && <p>Bank reference and payment screenshot required</p>}
                </fieldset>
              )}
              <p className="info">You can publish and share this event after saving the draft.</p>
            </>
          )}
          <Notice error={error || save.error} />
          {save.error && <Link to="/pricing">Review plan limits</Link>}
          <div className="spread line">
            {step > 0 && (
              <button type="button" disabled={save.isPending} onClick={() => move(step - 1)}>
                Back
              </button>
            )}
            <Continue busy={save.isPending}>
              {['Choose registration', 'Review event', 'Save draft'][step]}
            </Continue>
          </div>
        </form>
        <section className="panel stack" style={{ borderTop: '5px solid ' + info.theme_color }}>
          <span className="kicker">Event preview</span>
          {info.banner_url && <img className="cover" src={info.banner_url} alt="Event banner" />}
          <h2>{info.title || 'Untitled event'}</h2>
          <p>
            {date(info.event_date)} · IST
            <br />
            {info.venue || 'Venue to be announced'}
          </p>
          <p>{info.description}</p>
          <strong>
            {paid ? '₹' + info.entry_fee : 'Free entry'} ·{' '}
            {info.capacity ? info.capacity + ' places' : 'No capacity limit'}
          </strong>
          {info.registration_deadline && <small>Closes {date(info.registration_deadline)} IST</small>}
        </section>
      </div>
    </>
  )
}
