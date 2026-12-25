import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Title, State, Continue, Notice } from '@/components/ui/Kit'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import api from '@/lib/api'
export default function Settings() {
  const { data: club, error, refetch } = useAuth()
  const save = useMutation({
    mutationFn: async ({ kind, form }: { kind: string; form?: HTMLFormElement }) => {
      const body = form ? Object.fromEntries(new FormData(form)) : {}
      if (kind === 'change-password' && body.newPassword !== body.confirm)
        throw Error('New passwords must match.')
      const { data } = await api.request({
        method: kind === 'smtp' ? 'patch' : 'post',
        url: '/auth/' + kind,
        data: body,
      })
      if (kind === 'change-password') form?.reset()
      if (kind === 'smtp') await refetch()
      toast.success(data.message || 'Changes saved')
    },
  })
  if (!club) return <State error={error} retry={() => refetch()} />
  return (
    <>
      <Title title="Settings" subtitle={club.email}>
        <Link className="btn" to="/pricing">
          View plans
        </Link>
      </Title>
      <div className="pair">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate({ kind: 'change-password', form: e.currentTarget })
          }}
        >
          <h2>Change password</h2>
          <label>
            Current password
            <input name="currentPassword" autoComplete="current-password" type="password" required />
          </label>
          <label>
            New password
            <input
              name="newPassword"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
            <small>At least eight characters</small>
          </label>
          <label>
            Confirm new password
            <input name="confirm" type="password" autoComplete="new-password" required />
          </label>
          {save.variables?.kind === 'change-password' && <Notice error={save.error} />}
          <Continue busy={save.isPending}>Update password</Continue>
        </form>
        <section className="panel stack">
          <h2>Outgoing email</h2>
          {club.plan === 'free' ? (
            <>
              <p>
                Passes and feedback requests use the platform sender. Club Pro supports sending through
                your club’s own mail server.
              </p>
              <Link to="/pricing">Compare plans</Link>
            </>
          ) : (
            <>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  save.mutate({ kind: 'smtp', form: e.currentTarget })
                }}
              >
                <div className="pair">
                  <label>
                    SMTP host
                    <input required name="smtp_host" defaultValue={club.smtp_host} />
                  </label>
                  <label>
                    Port
                    <input
                      name="smtp_port"
                      type="number"
                      min={1}
                      max={65535}
                      defaultValue={club.smtp_port || 587}
                    />
                  </label>
                </div>
                <label>
                  SMTP username
                  <input required name="smtp_user" autoComplete="off" />
                </label>
                <label>
                  SMTP password
                  <input name="smtp_pass" type="password" required autoComplete="new-password" />
                </label>
                <label>
                  Sender name
                  <input name="smtp_from_name" defaultValue={club.smtp_from_name || club.name} />
                </label>
                <label>
                  Sender email
                  <input type="email" name="smtp_from_email" defaultValue={club.smtp_from_email} />
                </label>
                {save.variables?.kind !== 'change-password' && <Notice error={save.error} />}
                <Continue busy={save.isPending}>Save email settings</Continue>
              </form>
              <button
                disabled={!club.smtp_host || save.isPending}
                onClick={() => save.mutate({ kind: 'smtp/test' })}
              >
                Send test to {club.email}
              </button>
            </>
          )}
        </section>
      </div>
    </>
  )
}
