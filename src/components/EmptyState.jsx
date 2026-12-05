import './ui.css'

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="empty-state">
      {Icon ? (
        <div className="empty-state-icon" aria-hidden="true">
          <Icon size={28} strokeWidth={1.75} />
        </div>
      ) : null}
      <h2 className="empty-state-title">{title}</h2>
      {body ? <p className="empty-state-body">{body}</p> : null}
      {action ? <div>{action}</div> : null}
    </div>
  )
}
