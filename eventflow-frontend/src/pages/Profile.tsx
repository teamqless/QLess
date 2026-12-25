import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Title, State, Continue, Notice, date } from '@/components/ui/Kit'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { setStoredClub } from '@/lib/auth'
import api from '@/lib/api'
export default function Profile() {
  const { data: club, error, refetch } = useAuth()
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const { data } = await api.patch('/auth/profile', Object.fromEntries(form))
      setStoredClub(data.club)
      await refetch()
      toast.success('Club profile updated')
    },
  })
  if (!club) return <State error={error} retry={() => refetch()} />
  return (
    <>
      <Title title="Club profile" subtitle="The identity students see on your events" />
      <div className="split">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate(new FormData(e.currentTarget))
          }}
        >
          <label>
            Club name
            <input required name="name" defaultValue={club.name} />
          </label>
          <label>
            College
            <input name="college" defaultValue={club.college} />
          </label>
          <label>
            Contact number
            <input type="tel" name="phone" defaultValue={club.phone} />
          </label>
          <Notice error={save.error} />
          <div>
            <Continue busy={save.isPending}>Save changes</Continue>
          </div>
        </form>
        <section className="panel stack">
          {club.logo_url && <img src={club.logo_url} width="72" alt="Club logo" />}
          <h2>{club.name}</h2>
          <p>{club.email}</p>
          <div className="spread line">
            <small>Plan</small>
            <StatusPlan plan={club.plan} />
          </div>
          <small>Member since {date(club.created_at, false)}</small>
          <Link to="/settings">Password and email settings</Link>
        </section>
      </div>
    </>
  )
}
function StatusPlan({ plan }: { plan: string }) {
  return <span className="status">{plan}</span>
}
