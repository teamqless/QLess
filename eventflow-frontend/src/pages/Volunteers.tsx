import { useState } from 'react'
import { toast } from 'sonner'
import { useEvents } from '@/hooks/useEvents'
import { useVolunteers } from '@/hooks/useVolunteers'
import { Title, Status, State, CopyButton, Continue, message } from '@/components/ui/Kit'
import type { Volunteer } from '@/types'
import api from '@/lib/api'
function generate() {
  return String(1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000))
}
export default function Volunteers() {
  const events = useEvents(),
    vols = useVolunteers()
  const [code, setCode] = useState(generate),
    [busy, setBusy] = useState(false),
    [event, setEvent] = useState('')
  async function change(fn: () => Promise<unknown>) {
    setBusy(true)
    try {
      await fn()
      await vols.refetch()
      toast.success('Volunteer list updated')
    } catch (e) {
      toast.error(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Title title="Volunteers" subtitle="Assign a personal scanner code to each gate volunteer." />
      <div className="split">
        <section className="panel stack">
          <h2>Gate access</h2>
          {vols.isLoading ? (
            <State />
          ) : vols.error ? (
            <State error={vols.error} retry={() => vols.refetch()} />
          ) : (
            <div className="list">
              {vols.data?.map((v: Volunteer) => (
                <div key={v.id} className="entry">
                  <div className="grow">
                    <strong>{v.name}</strong>
                    <small>
                      {events.data?.find((e) => e.id === v.event_id)?.title ||
                        (v.event_id ? 'Assigned event' : 'All club events')}
                    </small>
                  </div>
                  <Status value={v.is_active ? 'active' : 'inactive'} />
                  <div className="row">
                    {v.is_active && (
                      <>
                        <CopyButton value={v.access_code}>{v.access_code}</CopyButton>
                        {v.event_id && (
                          <CopyButton value={location.origin + '/scanner/login?event=' + v.event_id}>
                            Scanner link
                          </CopyButton>
                        )}
                      </>
                    )}
                    <button
                      disabled={busy}
                      onClick={() =>
                        change(() =>
                          api.patch('/scanner/volunteers/' + v.id, { is_active: !v.is_active }),
                        )
                      }
                    >
                      {v.is_active ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              ))}
              {!vols.data?.length && <p>No volunteers assigned yet.</p>}
            </div>
          )}
        </section>
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            const name = new FormData(form).get('name')
            change(async () => {
              await api.post('/scanner/volunteers', { name, event_id: event, access_code: code })
              form.reset()
              setCode(generate)
              setEvent('')
            })
          }}
        >
          <h2>Add a volunteer</h2>
          <label>
            Name
            <input name="name" required pattern=".*\S.*" />
          </label>
          <label>
            Event
            <select value={event} required onChange={(e) => setEvent(e.target.value)}>
              <option value="">Choose an event</option>
              {events.data
                ?.filter((e) => e.status !== 'completed')
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
            </select>
          </label>
          <div className="spread">
            <strong className="passcode">{code}</strong>
            <button type="button" onClick={() => setCode(generate())}>
              New code
            </button>
          </div>
          <small>
            Share the scanner link and code privately after saving. The event must be published to scan.
          </small>
          <Continue busy={busy}>Add volunteer</Continue>
        </form>
      </div>
    </>
  )
}
