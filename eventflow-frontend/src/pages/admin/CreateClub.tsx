import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { adminHeaders } from './AdminDashboard'
import api from '@/lib/api'
import { Title, Notice, Continue, CopyButton } from '@/components/ui/Kit'
export default function CreateClub() {
  const [pass, setPass] = useState('')
  const cache = useQueryClient()
  const save = useMutation({
    mutationFn: async (body: FormData) => {
      const { data } = await api.post('/admin/clubs', Object.fromEntries(body), {
        headers: adminHeaders(),
      })
      await cache.invalidateQueries({ queryKey: ['admin-clubs'] })
      return data.club
    },
  })
  return (
    <>
      <Title title="Create club">
        <Link to="/admin/dashboard">Club directory</Link>
      </Title>
      <div className="split">
        {save.data ? (
          <section className="panel stack">
            <h2>{save.data.name} is ready</h2>
            <p>{save.data.email}</p>
            <p>Share this temporary password privately. It won’t be visible after you leave.</p>
            <code>{pass}</code>
            <CopyButton value={pass}>Copy password</CopyButton>
            <button
              onClick={() => {
                setPass('')
                save.reset()
              }}
            >
              Add another club
            </button>
          </section>
        ) : (
          <form
            className="panel stack"
            onSubmit={(e) => {
              e.preventDefault()
              save.mutate(new FormData(e.currentTarget))
            }}
          >
            <label>
              Club name
              <input name="name" required minLength={2} />
            </label>
            <label>
              Organizer email
              <input name="email" type="email" required />
            </label>
            <label>
              Plan
              <select name="plan">
                <option value="free">Free</option>
                <option value="pro">Club Pro</option>
                <option value="institution">Institution</option>
              </select>
            </label>
            <div className="row">
              <label className="grow">
                Temporary password
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                  required
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  disabled={save.isPending}
                />
              </label>
              <button
                style={{ alignSelf: 'end' }}
                type="button"
                disabled={save.isPending}
                onClick={() => setPass(crypto.randomUUID().slice(0, 18))}
              >
                Generate
              </button>
            </div>
            <Notice error={save.error} />
            <Continue busy={save.isPending}>Create account</Continue>
          </form>
        )}
        <p>The organizer can sign in with this email and change their password under Settings.</p>
      </div>
    </>
  )
}
