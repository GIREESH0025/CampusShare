import './MessageBubble.css'

export function MessageBubble({ message, isOwn }) {
  if (message.kind === 'system') {
    return <div className="msg-system">{message.body}</div>
  }

  const time = message.created_at
    ? new Date(message.created_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

  return (
    <div className={`msg-row ${isOwn ? 'msg-row-own' : 'msg-row-other'}`}>
      <div className={`msg-bubble ${isOwn ? 'msg-bubble-own' : 'msg-bubble-other'}`}>
        {message.body}
      </div>
      {time ? <span className="msg-time">{time}</span> : null}
    </div>
  )
}
