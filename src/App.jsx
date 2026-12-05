import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { AppShell } from './components/AppShell.jsx'
import {
  RequireAdmin,
  RequireAuth,
  RequireOnboarding,
  RequirePublicBrowse,
} from './components/RouteGuards.jsx'
import { Landing } from './pages/Landing.jsx'
import { Login } from './pages/Login.jsx'
import { Onboarding } from './pages/Onboarding.jsx'
import { Home } from './pages/Home.jsx'
import { NewItem } from './pages/NewItem.jsx'
import { ItemDetail } from './pages/ItemDetail.jsx'
import { EditItem } from './pages/EditItem.jsx'
import { Chats } from './pages/Chats.jsx'
import { ChatThread } from './pages/ChatThread.jsx'
import { Wanted } from './pages/Wanted.jsx'
import { NewWanted } from './pages/NewWanted.jsx'
import { Me } from './pages/Me.jsx'
import { PublicProfile } from './pages/PublicProfile.jsx'
import { Notifications } from './pages/Notifications.jsx'
import { Admin } from './pages/Admin.jsx'
import { Rules } from './pages/Rules.jsx'
import { Privacy } from './pages/Privacy.jsx'

function NotFound() {
  return (
    <main className="container" style={{ paddingBlock: '32px' }}>
      <h1>Page not found</h1>
      <p style={{ marginTop: '8px', color: 'var(--midnight-75)' }}>
        That page does not exist.
      </p>
      <div style={{ marginTop: '20px' }}>
        <Link to="/" className="btn btn-primary">
          Go home
        </Link>
      </div>
    </main>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/privacy" element={<Privacy />} />

          <Route element={<RequireOnboarding />}>
            <Route path="/onboarding" element={<Onboarding />} />
          </Route>

          <Route element={<AppShell />}>
            <Route element={<RequirePublicBrowse />}>
              <Route path="/home" element={<Home />} />
              <Route path="/wanted" element={<Wanted />} />
            </Route>

            <Route element={<RequireAuth />}>
              <Route path="/items/new" element={<NewItem />} />
              <Route path="/items/:id" element={<ItemDetail />} />
              <Route path="/items/:id/edit" element={<EditItem />} />
              <Route path="/chats" element={<Chats />} />
              <Route path="/chats/:id" element={<ChatThread />} />
              <Route path="/wanted/new" element={<NewWanted />} />
              <Route path="/me" element={<Me />} />
              <Route path="/users/:id" element={<PublicProfile />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>

            <Route element={<RequireAdmin />}>
              <Route path="/admin/*" element={<Admin />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
