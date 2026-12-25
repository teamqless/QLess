import { useState, useEffect } from 'react'
import { useEvents } from '@/hooks/useEvents'
import { Link, useSearchParams } from 'react-router-dom'
import { Title, Continue, Notice, Stats } from '@/components/ui/Kit'
import { useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

type Step = 'url' | 'map' | 'import' | 'done'

interface PreviewData {
  headers: string[]
  preview_rows: string[][]
  total_rows: number
  csv_url: string
}

interface ImportResult {
  message: string
  results: { imported: number; skipped: number; failed: number; errors: string[] }
}

export default function SheetImport() {
  const cache = useQueryClient()
  const { data: events, error: eventsError } = useEvents('published')
  const [searchParams] = useSearchParams()
  const initialEventId = searchParams.get('event') || ''

  const [step, setStep] = useState<Step>('url')
  const [sheetUrl, setSheetUrl] = useState('')
  const [eventId, setEventId] = useState(initialEventId)
  const [preview, setPreview] = useState<PreviewData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sendQr, setSendQr] = useState(true)
  const [result, setResult] = useState<ImportResult | null>(null)

  // Wait for events to load if we have an initialEventId but eventId isn't set
  useEffect(() => {
    if (initialEventId && events && !eventId) {
      setEventId(initialEventId)
    }
  }, [initialEventId, events, eventId])

  // Column mapping — which sheet column maps to which field
  const [colMap, setColMap] = useState<Record<string, string>>({
    name: '',
    email: '',
  })

  const fetchPreview = async () => {
    if (!sheetUrl.trim()) {
      setError('Enter a Google Sheets URL')
      return
    }
    if (!eventId) {
      setError('Select an event')
      return
    }
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/sheets/preview', { sheet_url: sheetUrl })
      setPreview(data)
      // Auto-detect common column names
      const headers = data.headers.map((h: string) => h.toLowerCase())
      const nameGuess = data.headers.find(
        (_: string, i: number) => headers[i].includes('name') && !headers[i].includes('email'),
      )
      const emailGuess = data.headers.find(
        (_: string, i: number) => headers[i].includes('email') || headers[i].includes('mail'),
      )
      setColMap(() => ({
        name: nameGuess || '',
        email: emailGuess || '',
      }))
      setStep('map')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch sheet')
    } finally {
      setLoading(false)
    }
  }

  const runImport = async () => {
    if (!colMap.email) {
      setError('You must map the Email column')
      return
    }
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/sheets/import', {
        sheet_url: sheetUrl,
        event_id: eventId,
        column_map: colMap,
        send_qr: sendQr,
      })
      setResult(data)
      for (const key of ['dashboard', 'events', 'registrations'])
        cache.invalidateQueries({ queryKey: [key] })
      setStep('done')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Import failed')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setStep('url')
    setSheetUrl('')
    setPreview(null)
    setResult(null)
    setError('')
    setColMap({ name: '', email: '' })
  }

  return (
    <>
      <Title title="Import registrations" subtitle="For free events using Google Forms" />
      <section className="panel stack">
        {step === 'url' && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              fetchPreview()
            }}
          >
            <h2>Connect a response sheet</h2>
            <Notice error={eventsError} />
            {events && !events.some((e) => !e.entry_fee && e.registration_type === 'sheet') && (
              <p>
                No eligible events. <Link to="/events/new">Create a free event</Link> with Google Sheets
                registration and publish it first.
              </p>
            )}
            <label>
              Published event
              <select value={eventId} required onChange={(e) => setEventId(e.target.value)}>
                <option value="">Choose a sheet event</option>
                {events
                  ?.filter((e) => !e.entry_fee && e.registration_type === 'sheet')
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Google Sheets URL
              <input
                type="url"
                required
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/..."
              />
            </label>
            <p className="warning">
              The sheet must be accessible to anyone with its link. Only use a copy containing data you
              have permission to share. Never include bank details or payment proofs.
            </p>
            <div>
              <Continue busy={loading}>Preview rows</Continue>
            </div>
          </form>
        )}
        {preview && step === 'map' && (
          <>
            <h2>Match columns ? {preview.total_rows} rows</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {preview.headers.map((h, i) => (
                      <th key={i}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.preview_rows.map((r, i) => (
                    <tr key={i}>
                      {r.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pair">
              {['email', 'name'].map((k) => (
                <label key={k}>
                  {k === 'email' ? 'Email (required)' : 'Student name'}
                  <select
                    value={colMap[k]}
                    onChange={(e) => setColMap({ ...colMap, [k]: e.target.value })}
                  >
                    <option value="">Select column</option>
                    {preview.headers.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <details>
              <summary>Additional fields</summary>
              {preview.headers
                .filter((h) => ![colMap.email, colMap.name].includes(h))
                .map((h) => (
                  <label className="check" key={h}>
                    <input
                      type="checkbox"
                      checked={!!colMap['extra_' + h]}
                      onChange={(e) => {
                        const next = { ...colMap }
                        if (e.target.checked) next['extra_' + h] = h
                        else delete next['extra_' + h]
                        setColMap(next)
                      }}
                    />
                    {h}
                  </label>
                ))}
            </details>
            <label className="check">
              <input type="checkbox" checked={sendQr} onChange={(e) => setSendQr(e.target.checked)} />
              Email QR passes to newly imported attendees
            </label>
            <div className="spread">
              <button disabled={loading} onClick={() => setStep('url')}>
                Back
              </button>
              <button className="primary" disabled={!colMap.email || loading} onClick={runImport}>
                {loading ? 'Importing...' : 'Import registrations'}
              </button>
            </div>
          </>
        )}
        {result && step === 'done' && (
          <>
            <h2>Import complete</h2>
            <p>{result.message}</p>
            <Stats
              items={{
                Imported: result.results.imported,
                Skipped: result.results.skipped,
                Failed: result.results.failed,
              }}
            />
            {result.results.errors.map((m, i) => (
              <p key={i} className="error">
                {m}
              </p>
            ))}
            <div className="spread">
              <button onClick={reset}>Import another</button>
              <Link to={'/events/' + eventId}>View event</Link>
            </div>
          </>
        )}
        <Notice error={error} />
      </section>
    </>
  )
}
