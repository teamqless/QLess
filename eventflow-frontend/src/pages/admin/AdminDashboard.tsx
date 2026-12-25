import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { getAdminToken } from '@/lib/auth'
import { Title, State, Notice, date } from '@/components/ui/Kit'
import { Plus, Search } from 'lucide-react'
import api from '@/lib/api'
import type { Club } from '@/types'
import { toast } from 'sonner'
export const adminHeaders = () => ({ Authorization: 'Bearer ' + getAdminToken() })
export default function AdminDashboard() {
  const [q, search] = useState('')
  const { data, error, refetch } = useQuery<Club[]>({
    queryKey: ['admin-clubs'],
    queryFn: async () => (await api.get('/admin/clubs', { headers: adminHeaders() })).data.clubs,
  })
  const save = useMutation({
    mutationFn: async ({ id, plan }: { id: string; plan: string }) => {
      await api.patch('/admin/clubs/' + id, { plan }, { headers: adminHeaders() })
      await refetch()
      toast.success('Plan updated')
    },
  })
  const clubs = data?.filter((c) =>
    (c.name + ' ' + c.email).toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <>
      <Title title="Club directory" subtitle="Manage club accounts and access plans">
        <Link to="/admin/create-club" className="btn primary">
          <Plus />
          Create club
        </Link>
      </Title>
      <section className="panel stack">
        <div className="spread">
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Search clubs"
              placeholder="Club name or email"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <small>{clubs?.length} clubs</small>
        </div>
        <Notice error={save.error} />
        {!clubs ? (
          <State error={error} retry={() => refetch()} />
        ) : (
          <div className="list">
            {clubs.map((c) => (
              <div className="entry" key={c.id}>
                <div className="grow">
                  <strong>{c.name}</strong>
                  <small>{c.email}</small>
                </div>
                <small>Joined {date(c.created_at, false)}</small>
                <label>
                  Plan
                  <select
                    aria-label={'Plan for ' + c.name}
                    value={c.plan}
                    disabled={save.isPending}
                    onChange={(e) => {
                      if (confirm('Change ' + c.name + ' to ' + e.target.value + '?'))
                        save.mutate({ id: c.id, plan: e.target.value })
                    }}
                  >
                    <option value="free">Free</option>
                    <option value="pro">Club Pro</option>
                    <option value="institution">Institution</option>
                  </select>
                </label>
              </div>
            ))}
            {!clubs.length && <p>No clubs found.</p>}
          </div>
        )}
      </section>
    </>
  )
}
