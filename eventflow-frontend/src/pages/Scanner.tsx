import { useState, useRef, useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'
import { useQueryClient } from '@tanstack/react-query'
import { clearVolunteerSession, getVolunteerToken, useLiveDashboard, useScan } from '@/hooks/useScanner'
import { useEventSocket } from '@/hooks/useSocket'
import QRScanner from '@/components/scanner/QRScanner'
import ScanResult from '@/components/scanner/ScanResult'
import type { ScanResponse } from '@/types'
export default function Scanner() {
  const { eventId = '' } = useParams()
  if (!getVolunteerToken() || eventId !== localStorage.getItem('scanner_event_id'))
    return <Navigate replace to={'/scanner/login?event=' + eventId} />
  return <Gate id={eventId} key={eventId} />
}
function Gate({ id }: { id: string }) {
  const navigate = useNavigate(),
    cache = useQueryClient(),
    live = useLiveDashboard(id),
    scan = useScan()
  const [result, set] = useState<ScanResponse>(),
    [busy, loading] = useState(false),
    [manual, toggle] = useState(false)
  const locked = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout>>(),
    previous = useRef({ token: '', time: 0 })
  const [stats, update] = useState<{ scanned_in: number; total_approved: number }>()
  useEffect(() => {
    if (live.data) update(live.data.stats)
  }, [live.data])
  useEventSocket({ eventId: id, useVolunteerToken: true, onLiveStats: update })
  useEffect(() => () => clearTimeout(timer.current), [])
  function exit() {
    clearVolunteerSession()
    cache.removeQueries({ queryKey: ['scanner'] })
    localStorage.removeItem('scanner_event_id')
    localStorage.removeItem('scanner_event_name')
    navigate('/scanner/login?event=' + id, { replace: true })
  }
  async function check(read: () => Promise<string>) {
    if (locked.current) return
    locked.current = true
    loading(true)
    let response: ScanResponse
    try {
      const token = await read()
      response = await scan.mutateAsync(token)
      if (response.result === 'success') {
        live.refetch()
        navigator.vibrate?.(80)
        try {
          const audio = new AudioContext(),
            tone = audio.createOscillator(),
            gain = audio.createGain()
          tone.frequency.value = 880
          gain.gain.value = 0.08
          tone.connect(gain)
          gain.connect(audio.destination)
          tone.onended = () => audio.close()
          tone.start()
          tone.stop(audio.currentTime + 0.14)
        } catch {}
      }
    } catch (error: any) {
      response = {
        result: 'invalid',
        message:
          error.response?.data?.message ||
          error.response?.data?.error ||
          'Check the QR image and connection, then try again.',
      }
    }
    loading(false)
    set(response)
    timer.current = setTimeout(
      () => {
        set(undefined)
        locked.current = false
      },
      response.result === 'success' ? 1000 : 2600,
    )
  }
  return (
    <main className="gate">
      <header className="spread">
        <div className="grow">
          <strong>{localStorage.getItem('scanner_event_name') || 'Gate scanner'}</strong>
          <br />
          <small>
            {stats ? stats.scanned_in + ' of ' + stats.total_approved + ' checked in' : 'Connecting…'}
          </small>
        </div>
        <button onClick={exit}>Exit scanner</button>
      </header>
      <div className="camera">
        <QRScanner
          onRead={(token) => {
            if (manual) return
            const same = previous.current.token === token && Date.now() - previous.current.time < 1800
            if (same) {
              previous.current.time = Date.now()
              return
            }
            if (!locked.current) {
              previous.current = { token, time: Date.now() }
              check(async () => token)
            }
          }}
        />
        {result && <ScanResult result={result} />}
      </div>
      <div className="stack">
        <p aria-live="polite">
          {busy
            ? 'Checking pass…'
            : live.error
              ? 'Live counts unavailable. Check your connection or sign in again.'
              : 'Hold a single QR pass inside the camera frame.'}
        </p>
        <div className="row">
          <button
            className="grow"
            disabled={busy}
            onClick={() => document.getElementById('upload-pass')?.click()}
          >
            Upload QR image
          </button>
          <input
            id="upload-pass"
            type="file"
            hidden
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) check(() => new Html5Qrcode('file-reader').scanFile(file, false))
            }}
          />
          <div id="file-reader" hidden />
          <button onClick={() => toggle(!manual)} aria-expanded={manual}>
            {manual ? 'Resume camera' : 'Enter QR text'}
          </button>
        </div>
        {manual && (
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              const token = String(new FormData(e.currentTarget).get('token')).trim()
              check(async () => token)
              toggle(false)
            }}
          >
            <input
              className="grow"
              required
              name="token"
              aria-label="Signed QR text"
              placeholder="Full signed QR text"
            />
            <button disabled={busy}>Check pass</button>
          </form>
        )}
      </div>
    </main>
  )
}
