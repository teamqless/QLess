import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import { setToken, setStoredClub, setAdminToken } from '@/lib/auth'
import Public from '@/components/layout/AuthLayout'
import Tickets from '@/components/Tickets'
import { Continue, Notice, message } from '@/components/ui/Kit'
import { Eye, EyeOff } from 'lucide-react'
export default function Login({ admin = false }: { admin?: boolean }) {
  const navigate = useNavigate(),
    cache = useQueryClient()
  const [busy, loading] = useState(false),
    [error, report] = useState(''),
    [visible, show] = useState(false)
  return (
    <Public>
      <div className="pair">
        <Tickets />
        <form
          className="panel stack"
          onSubmit={async (e) => {
            e.preventDefault()
            report('')
            loading(true)
            try {
              const { email, password } = Object.fromEntries(new FormData(e.currentTarget))
              const { data } = await api.post('/auth/login', { email: String(email).trim(), password })
              cache.clear()
              if (data.role === 'admin') {
                setAdminToken(data.token)
                navigate('/admin/dashboard', { replace: true })
              } else {
                setToken(data.token)
                setStoredClub(data.club)
                navigate('/dashboard', { replace: true })
              }
            } catch (err) {
              report(message(err))
            } finally {
              loading(false)
            }
          }}
        >
          <span className="kicker">{admin ? 'Administration' : 'Club workspace'}</span>
          <h1>{admin ? 'Admin sign in' : 'Welcome back'}</h1>
          <label>
            {admin ? 'Administrator username' : 'Club email or username'}
            <input autoComplete="username" required name="email" />
          </label>
          <div className="row">
            <label className="grow">
              Password
              <input
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                name="password"
                required
              />
            </label>
            <button
              style={{ alignSelf: 'end' }}
              type="button"
              onClick={() => show(!visible)}
              aria-label={visible ? 'Hide password' : 'Show password'}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          <Notice error={error} />
          <Continue busy={busy}>Sign in</Continue>
          <p className="line">
            {admin ? (
              <Link to="/login">Club sign in</Link>
            ) : (
              <>
                Need club access? <Link to="/signup">Contact the team</Link>
              </>
            )}
          </p>
          <Link to="/scanner/login">Volunteer scanner</Link>
        </form>
      </div>
    </Public>
  )
}
