import { Outlet } from 'react-router-dom'
import { TopBar } from './TopBar.jsx'
import { BottomNav } from './BottomNav.jsx'
import './nav.css'

export function AppShell() {
  return (
    <div className="app-shell">
      <TopBar />
      <main className="app-main">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
