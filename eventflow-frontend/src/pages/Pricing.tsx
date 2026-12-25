import { toast } from 'sonner'
import Public from '@/components/layout/AuthLayout'
import { Notice } from '@/components/ui/Kit'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '@/lib/api'
import { getStoredClub, setStoredClub } from '@/lib/auth'
import { isAuthenticated } from '@/lib/auth'

export default function Pricing() {
  const club = getStoredClub()
  const navigate = useNavigate()
  const authed = isAuthenticated()
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState('')

  const handleUpgrade = async (planId: string) => {
    if (!authed) {
      navigate('/login')
      return
    }
    if (planId === 'institution') {
      window.location.href = 'mailto:hello@qless.app?subject=Institution Plan Inquiry'
      return
    }

    setLoading(planId)
    setError('')
    try {
      const { data: orderData } = await api.post('/billing/order', { plan: planId })

      if (orderData.manual_upgrade) {
        toast.info(orderData.message)
        setLoading(null)
        return
      }

      // Load Razorpay script dynamically
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onerror = () => {
        setError('Checkout could not load')
        setLoading(null)
      }
      document.body.appendChild(script)
      script.onload = () => {
        const options = {
          key: orderData.key_id,
          amount: orderData.amount,
          currency: orderData.currency,
          name: 'QLess',
          description: `Club Pro Plan`,
          order_id: orderData.order_id,
          prefill: {
            name: club?.name || '',
            email: club?.email || '',
          },
          theme: { color: '#2346bf' },
          handler: async (response: any) => {
            try {
              const { data } = await api.post('/billing/verify', {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan: planId,
              })
              setStoredClub(data.club)
              navigate('/dashboard')
              toast.success(data.message)
            } catch (err: any) {
              setLoading(null)
              setError(err.response?.data?.error || 'Payment verification failed')
            }
          },
          modal: { ondismiss: () => setLoading(null) },
        }
        const rzp = new (window as any).Razorpay(options)
        rzp.open()
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong')
      setLoading(null)
    }
  }

  return (
    <Public>
      <section className="center stack">
        <h1>Club plans</h1>
        <p>Organizers manage the plan. Students only pay the entry fee set by their club.</p>
        <Notice error={error} />
        <div className="panel list">
          {[
            ['free', 'Free', 'Rs. 0', 'Run your first event with registration and gate scanning.'],
            [
              'pro',
              'Club Pro',
              'Rs. 499 per event',
              'Create additional events and use your own outgoing email server.',
            ],
            [
              'institution',
              'Institution',
              'Rs. 4,999 per year',
              'Contact the team about access for multiple clubs.',
            ],
          ].map(([id, label, price, copy]) => (
            <div key={id} className="entry">
              <div className="grow">
                <h2>{label}</h2>
                <strong>{price}</strong>
                <p>{copy}</p>
              </div>
              {club?.plan === id ? (
                <span className="status">Current plan</span>
              ) : id === 'institution' ? (
                <a href="mailto:team.qless@gmail.com?subject=Institution%20plan">Contact team</a>
              ) : id === 'pro' && club?.plan !== 'institution' ? (
                <button className="primary" disabled={!!loading} onClick={() => handleUpgrade(id)}>
                  {authed ? 'Upgrade' : 'Sign in to upgrade'}
                </button>
              ) : (
                !authed && <Link to="/signup">Request access</Link>
              )}
            </div>
          ))}
        </div>
        <Link to={authed ? '/settings' : '/'}>{authed ? 'Back to settings' : 'Home'}</Link>
      </section>
    </Public>
  )
}
