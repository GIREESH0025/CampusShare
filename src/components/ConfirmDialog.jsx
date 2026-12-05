import { BottomSheet } from './BottomSheet.jsx'
import { Button } from './Button.jsx'

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <BottomSheet open={open} title={title} onClose={onCancel}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <p style={{ color: 'var(--midnight-75)' }}>{message}</p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            variant="secondary"
            fullWidth
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            fullWidth
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? 'Working...' : confirmLabel}
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
