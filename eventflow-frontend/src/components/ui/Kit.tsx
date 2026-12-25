import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, X, Plus, ArrowRight, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
export const message = (error: any) =>
  error?.response?.data?.error || error?.message || 'Please try again.'
export const date = (v?: string, time = true) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(time ? { hour: 'numeric', minute: '2-digit' } : {}),
        timeZone: 'Asia/Kolkata',
      })
    : 'Date to be announced'
export function Logo() {
  return (
    <Link className="brand" to="/">
      <img src="/favicon.svg" width="35" height="35" alt="" />
      QLess
    </Link>
  )
}
export function Title({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <div className="spread title">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="row">{children}</div>
    </div>
  )
}
export function NewEvent() {
  return (
    <Link className="btn primary" to="/events/new">
      <Plus />
      Create event
    </Link>
  )
}
export function CopyButton({ value, children }: { value: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          toast.success('Copied to clipboard')
        } catch {
          window.prompt('Copy this text', value)
        }
      }}
    >
      <Copy />
      {children}
    </button>
  )
}
export function State({
  error,
  retry,
  children,
}: {
  error?: unknown
  retry?: () => unknown
  children?: ReactNode
}) {
  return (
    <div className="panel empty" role={error ? 'alert' : 'status'}>
      {error ? (
        <>
          <p>{message(error)}</p>
          {retry && (
            <button onClick={retry}>
              <RefreshCw />
              Retry
            </button>
          )}
        </>
      ) : (
        children || 'Loading…'
      )}
    </div>
  )
}
export function Notice({ error }: { error: unknown }) {
  return error ? (
    <p role="alert" className="error">
      {typeof error === 'string' ? error : message(error)}
    </p>
  ) : null
}
export function Status({ value }: { value: string }) {
  return (
    <span className={'status ' + value}>
      {['approved', 'published', 'active', 'paid', 'sent'].includes(value) && <Check size={14} />}
      {value}
    </span>
  )
}
export function Stats({ items }: { items: Record<string, number> }) {
  return (
    <dl className="stats">
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="stack">
        <div className="spread">
          <h2>{title}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Continue({ busy = false, children }: { busy?: boolean; children: ReactNode }) {
  return (
    <button className="primary" disabled={busy}>
      {busy ? 'Working…' : children}
      <ArrowRight />
    </button>
  )
}
export function Timeline({ values }: { values: Record<string, number> }) {
  const days = Object.keys(values).sort().slice(-14),
    max = Math.max(...days.map((d) => values[d]), 1)
  return (
    <section className="panel stack">
      <div className="spread">
        <h2>Registration activity</h2>
        <small>Last 14 active dates · UTC</small>
      </div>
      {days.length ? (
        <div className="chart">
          {days.map((d) => (
            <div key={d} title={d + ' · ' + values[d]}>
              <b>{values[d]}</b>
              <i style={{ height: (88 * values[d]) / max + 'px' }} />
              <small>
                {new Date(d).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  timeZone: 'UTC',
                })}
              </small>
            </div>
          ))}
        </div>
      ) : (
        <p>Daily totals appear after the first registration.</p>
      )}
    </section>
  )
}
