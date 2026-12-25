import { CheckCircle2, XCircle, Clock } from 'lucide-react'
import type { ScanResponse } from '@/types'
export default function ScanResult({ result: r }: { result: ScanResponse }) {
  const ok = r.result === 'success',
    used = r.result === 'already_scanned'
  const Icon = ok ? CheckCircle2 : used ? Clock : XCircle
  return (
    <div role="alert" className={'result ' + r.result}>
      <Icon size={48} />
      <h1>{ok ? 'Entry granted' : used ? 'Already checked in' : 'Entry not confirmed'}</h1>
      <strong>{r.attendee?.name}</strong>
      {!ok && <p>{r.message}</p>}
      {r.scanned_at && (
        <p>{new Date(r.scanned_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
      )}
    </div>
  )
}
