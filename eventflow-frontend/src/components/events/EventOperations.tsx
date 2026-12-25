import { Stats } from '@/components/ui/Kit'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { Event } from '@/types'

export default function EventOperations({ event }: { event: Event }) {
  const [file, setFile] = useState<File>()
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const cache = useQueryClient()
  const mail = useQuery({
    queryKey: ['event-mail', event.id],
    queryFn: async () => (await api.get('/automation/' + event.id + '/mail')).data,
    refetchInterval: (query) => (query.state.data?.pending ? 10000 : 60000),
  })
  if (!['published', 'closed', 'completed'].includes(event.status)) return null

  async function run(action: 'reconcile' | 'complete' | 'retry') {
    if (
      action === 'complete' &&
      !window.confirm('End scanning and email this feedback link to everyone checked in?')
    )
      return
    if (
      action === 'reconcile' &&
      !window.confirm(
        'Approve exact matches and queue their QR emails? Use only credits for this event.',
      )
    )
      return
    setBusy(true)
    setMessage('')
    try {
      const body = action === 'complete' ? { link } : { csv: await file?.text() }
      const { data } = await api.post('/automation/' + event.id + '/' + action, body)
      await mail.refetch()
      setMessage(
        action === 'retry'
          ? data.queued + ' emails requeued.'
          : action === 'complete'
            ? data.queued + ' feedback emails queued.'
            : data.queued + ' approved and queued for QR email. See Pending for exceptions.',
      )
      await Promise.all(
        ['events', 'registrations', 'dashboard'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      )
    } catch (error: any) {
      setMessage(error.response?.data?.error || 'Could not confirm the result. Refresh before retrying.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="stack">
      {event.status === 'completed' ? (
        <p>Event completed. Scanning is closed.</p>
      ) : (
        <>
          {event.entry_fee > 0 && (
            <div className="panel stack">
              <h2>Match payments</h2>
              <p>
                Include only incoming payments for this event. Use a CSV with UTR and Credit columns in
                rupees. Matching receipts are approved and passes are emailed automatically.
              </p>
              <div className="row">
                <label className="grow">
                  Bank credits (CSV up to 3 MB)
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => {
                      const csv = e.target.files?.[0]
                      setFile(csv && csv.size <= 3000000 ? csv : undefined)
                      setMessage(csv && csv.size > 3000000 ? 'File exceeds 3 MB.' : '')
                    }}
                  />
                </label>
                <button
                  style={{ alignSelf: 'end' }}
                  className="primary"
                  disabled={!file || busy}
                  onClick={() => run('reconcile')}
                >
                  Match and approve
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {mail.data && (
        <>
          <h2>Automated email</h2>
          <Stats
            items={{
              'Passes sent': mail.data.passes,
              'Feedback requests': mail.data.feedback,
              Queued: mail.data.pending,
              Failed: mail.data.failed,
            }}
          />
          {mail.data.failed > 0 && (
            <div>
              <button disabled={busy} onClick={() => run('retry')}>
                Retry failed emails
              </button>
            </div>
          )}
        </>
      )}
      {mail.isError && <p>Mail status unavailable</p>}
      {event.status !== 'completed' && (
        <details className="panel">
          <summary>End event and request feedback</summary>
          <p>Closes scanning and sends the feedback form only to attendees who checked in.</p>
          <div className="row">
            <label className="grow">
              Feedback form URL
              <input
                type="url"
                placeholder="https://forms.gle/..."
                value={link}
                onChange={(e) => setLink(e.target.value)}
              />
            </label>
            <button
              style={{ alignSelf: 'end' }}
              className="danger"
              disabled={busy || !link}
              onClick={() => run('complete')}
            >
              Complete event
            </button>
          </div>
        </details>
      )}
      {(busy || message) && (
        <p className="info" role="status">
          {busy ? 'Processing...' : message}
        </p>
      )}
    </section>
  )
}
