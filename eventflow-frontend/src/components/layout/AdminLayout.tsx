import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  CalendarDays,
  Users,
  LayoutDashboard,
  Settings,
  UserCircle,
  FileSpreadsheet,
  LogOut,
  Building2,
  Plus,
  Menu,
  X,
} from 'lucide-react'
import { adminLogout, logout, getStoredClub } from '@/lib/auth'
import { Logo } from '@/components/ui/Kit'
import { useState, useEffect } from 'react'
const clubLinks = [
  ['/dashboard', 'Overview', LayoutDashboard],
  ['/events', 'Events', CalendarDays],
  ['/volunteers', 'Volunteers', Users],
  ['/import', 'Import sheet', FileSpreadsheet],
  ['/profile', 'Club profile', UserCircle],
  ['/settings', 'Settings', Settings],
] as const
const adminLinks = [
  ['/admin/dashboard', 'Clubs', Building2],
  ['/admin/create-club', 'Create club', Plus],
] as const
export default function AdminLayout({ admin = false }: { admin?: boolean }) {
  const [open, setOpen] = useState(false)
  const path = useLocation().pathname
  useEffect(() => setOpen(false), [path])
  const club = getStoredClub()
  return (
    <div
      className="workspace"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <aside>
        <div className="spread">
          <Logo />
          <button
            className="toggle"
            aria-expanded={open}
            aria-label="Navigation menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <div className={'rail ' + (open ? 'open' : '')}>
          <div className="account">
            <span className="kicker">{admin ? 'Administration' : 'Club workspace'}</span>
            <strong>{admin ? 'Platform admin' : club?.name || 'My club'}</strong>
          </div>
          <nav aria-label="Workspace">
            {(admin ? adminLinks : clubLinks).map(([path, label, Icon]) => (
              <NavLink to={path} key={path}>
                <Icon />
                {label}
              </NavLink>
            ))}
          </nav>
          <button className="quiet" onClick={admin ? adminLogout : logout}>
            <LogOut />
            Sign out
          </button>
        </div>
      </aside>
      <main id="main" className="desk">
        <Outlet />
      </main>
    </div>
  )
}
