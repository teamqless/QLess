import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Kit'
import type { ReactNode } from 'react'
export default function Public({ children }: { children: ReactNode }) {
  return (
    <div className="public paper">
      <div className="wrap">
        <header className="spread">
          <Logo />
          <Link to="/signup">Contact team</Link>
        </header>
        <main>{children}</main>
      </div>
    </div>
  )
}
