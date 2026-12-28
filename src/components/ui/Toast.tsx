import { useEffect } from 'react'
import { Icon } from './Icon'
type ToastProps = { message: string; onClose: () => void }
export function Toast({ message, onClose }: ToastProps) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(onClose, 5000)
    return () => window.clearTimeout(timer)
  }, [message, onClose])
  return (
    <div className="toast" role="status" hidden={!message} aria-atomic="true">
      <Icon name="info" size={19} />
      <span>{message}</span>
      <button className="icon-button" aria-label="Закрыть уведомление" onClick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}
