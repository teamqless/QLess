import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
export default function QRScanner({ onRead }: { onRead: (token: string) => void }) {
  const [width, resize] = useState(window.innerWidth)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function onResize() {
      clearTimeout(timer)
      timer = setTimeout(() => resize(window.innerWidth), 220)
    }
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [])
  const read = useRef(onRead)
  read.current = onRead
  const [status, set] = useState('Starting camera…')
  useEffect(() => {
    let cancelled = false
    set('Starting camera...')
    const camera = new Html5Qrcode('camera')
    const start = async () => {
      try {
        await camera.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: (w, h) => {
              const size = Math.floor(Math.min(w, h) * 0.78)
              return { width: size, height: size }
            },
          },
          (value) => {
            if (!cancelled) read.current(value)
          },
          () => {},
        )
        if (cancelled) await camera.stop()
        else set('')
      } catch {
        if (!cancelled)
          set(
            'Camera unavailable. Allow camera access over HTTPS and reload, or upload a QR image below.',
          )
      }
    }
    const timer = setTimeout(start, 0)
    return () => {
      cancelled = true
      clearTimeout(timer)
      if (camera.isScanning) camera.stop().catch(() => {})
    }
  }, [width])
  return (
    <>
      <div key={width} id="camera" />
      {status && (
        <p role="status" style={{ padding: 20 }}>
          {status}
        </p>
      )}
    </>
  )
}
