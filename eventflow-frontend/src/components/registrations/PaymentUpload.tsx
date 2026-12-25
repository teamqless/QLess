import { useUploadPaymentScreenshot } from '@/hooks/useRegistrations'
import { useState, useEffect } from 'react'
import { Notice } from '@/components/ui/Kit'
export default function PaymentUpload({
  fee,
  onChange,
}: {
  fee: number
  onChange: (value: string) => void
}) {
  const upload = useUploadPaymentScreenshot()
  const [preview, show] = useState(''),
    [warning, warn] = useState('')
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  return (
    <section className="line stack">
      <h2>Payment · ₹{fee}</h2>
      <p>
        Follow the club’s payment instructions. Use the bank reference from the receipt so the club can
        match your payment.
      </p>
      <label>
        UTR or transaction ID *
        <input
          required
          name="payment_ref"
          pattern="[A-Za-z0-9]{8,35}"
          title="8 to 35 letters and digits"
          autoComplete="off"
        />
      </label>
      <label>
        Payment screenshot *
        <input
          type="file"
          required
          accept="image/jpeg,image/png"
          disabled={upload.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0]
            onChange('')
            show('')
            warn('')
            upload.reset()
            if (!file) return
            if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 5242880) {
              e.target.value = ''
              return warn('Choose a JPG or PNG up to 5 MB.')
            }
            const control = e.target
            upload.mutate(file, {
              onSuccess: (url) => {
                onChange(url)
                show(URL.createObjectURL(file))
              },
              onError: () => {
                control.value = ''
              },
            })
          }}
        />
        <small>JPG or PNG up to 5 MB. Include the full reference and amount.</small>
      </label>
      {upload.isPending && <p role="status">Uploading screenshot…</p>}
      <Notice error={warning || upload.error} />
      {preview && (
        <details>
          <summary>Screenshot uploaded · View</summary>
          <img className="proof" src={preview} alt="Payment receipt" />
        </details>
      )}
    </section>
  )
}
