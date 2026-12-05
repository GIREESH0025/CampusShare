import { Outlet, useMatch } from 'react-router-dom'
import { TopBar } from './TopBar.jsx'
import { BottomNav } from './BottomNav.jsx'
import './nav.css'

export function AppShell() {
  const isChatThread = Boolean(useMatch('/chats/:id'))

  return (
    <div className="app-shell">
      <TopBar />
      <main className={`app-main ${isChatThread ? 'app-main-chat' : ''}`}>
        <Outlet />
      </main>
      {!isChatThread ? <BottomNav /> : null}
    </div>
  )
}
