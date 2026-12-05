import { useCallback, useEffect, useState } from 'react'
import { AdminReportsTab } from '../components/AdminReportsTab.jsx'
import { AdminListingsTable, AdminUsersTable } from '../components/AdminTables.jsx'
import { Button } from '../components/Button.jsx'
import { Chips } from '../components/Chips.jsx'
import { ConfirmDialog } from '../components/ConfirmDialog.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { Toast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import {
  adminBlockUser,
  adminDismissReport,
  adminRemoveItem,
  adminWarnUser,
  fetchAdminDashboard,
} from '../lib/adminApi.js'
import './Admin.css'

const TABS = [
  { value: 'reports', label: 'Reports' },
  { value: 'listings', label: 'Listings' },
  { value: 'users', label: 'Users' },
]

export function Admin() {
  const { user } = useAuth()
  const [tab, setTab] = useState('reports')
  const [data, setData] = useState({ stats: null, reports: [], items: [], users: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmOp, setConfirmOp] = useState(null)
  const [toast, setToast] = useState(null)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchAdminDashboard()
      setData(result)
    } catch (err) {
      setError(err.message || 'Could not load admin dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  async function runConfirmed() {
    if (!confirmOp) return
    setBusy(true)
    try {
      if (confirmOp.kind === 'dismiss') {
        await adminDismissReport({ reportId: confirmOp.report.id })
        setToast({ type: 'success', message: 'Report dismissed.' })
      } else if (confirmOp.kind === 'remove_item') {
        await adminRemoveItem({
          itemId: confirmOp.item?.id || confirmOp.report.target_item.id,
          reportId: confirmOp.report?.id || null,
        })
        setToast({ type: 'success', message: 'Listing removed.' })
      } else if (confirmOp.kind === 'warn') {
        await adminWarnUser({
          userId: confirmOp.targetUser?.id || confirmOp.report.target_user_id,
          reportId: confirmOp.report?.id || null,
        })
        setToast({ type: 'success', message: 'Warning sent.' })
      } else if (confirmOp.kind === 'block') {
        const targetId = confirmOp.targetUser?.id || confirmOp.report.target_user_id
        const nextBlocked = confirmOp.nextBlocked ?? true
        await adminBlockUser({
          userId: targetId,
          blocked: nextBlocked,
          reportId: confirmOp.report?.id || null,
        })
        setToast({
          type: 'success',
          message: nextBlocked ? 'User blocked.' : 'User unblocked.',
        })
      }
      setConfirmOp(null)
      await loadDashboard()
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Admin action failed.' })
      setConfirmOp(null)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Spinner centered label="Loading admin dashboard" />

  if (error) {
    return (
      <section className="container admin-page">
        <EmptyState
          title="Could not load admin dashboard"
          body={error}
          action={<Button variant="primary" onClick={loadDashboard}>Retry</Button>}
        />
      </section>
    )
  }

  const stats = data.stats || {}

  return (
    <section className="container admin-page">
      <h1 className="admin-title">Admin</h1>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <span className="admin-stat-value">{stats.students ?? 0}</span>
          <span className="admin-stat-label">Students</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-value">{stats.listings ?? 0}</span>
          <span className="admin-stat-label">Listings</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-value">{stats.deals_completed ?? 0}</span>
          <span className="admin-stat-label">Deals completed</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-value">{stats.free_items_given ?? 0}</span>
          <span className="admin-stat-label">Free items given</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-value">₹{stats.total_value_traded ?? 0}</span>
          <span className="admin-stat-label">Value traded</span>
        </div>
      </div>

      <Chips label="Admin sections" options={TABS} value={tab} onChange={setTab} />

      {tab === 'reports' ? (
        <AdminReportsTab
          reports={data.reports}
          busy={busy}
          onAction={(op) => setConfirmOp(op)}
        />
      ) : tab === 'listings' ? (
        <AdminListingsTable
          items={data.items}
          busy={busy}
          onRemoveItem={(item) => setConfirmOp({ kind: 'remove_item', item })}
        />
      ) : (
        <AdminUsersTable
          users={data.users}
          currentUserId={user?.id}
          busy={busy}
          onWarnUser={(targetUser) => setConfirmOp({ kind: 'warn', targetUser })}
          onToggleBlock={(targetUser) =>
            setConfirmOp({
              kind: 'block',
              targetUser,
              nextBlocked: !targetUser.is_blocked,
            })
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmOp)}
        title="Confirm admin action"
        message={
          confirmOp?.kind === 'dismiss'
            ? 'Dismiss this report without taking action.'
            : confirmOp?.kind === 'remove_item'
              ? 'Remove this listing from CampusShare.'
              : confirmOp?.kind === 'warn'
                ? 'Send a formal warning notification to this student.'
                : confirmOp?.nextBlocked === false
                  ? 'Unblock this student so they can use CampusShare again.'
                  : 'Block this student and remove their active listings.'
        }
        confirmLabel="Confirm"
        destructive={confirmOp?.kind === 'remove_item' || confirmOp?.nextBlocked !== false}
        busy={busy}
        onConfirm={runConfirmed}
        onCancel={() => setConfirmOp(null)}
      />

      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
    </section>
  )
}
