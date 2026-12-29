import { useEffect, useState } from 'react'
import { Icon } from './Icon'

const SUCCESS_TOAST_MS = 4200
const ERROR_TOAST_MS = 7000

export type Notice = { id: number; message: string; tone: 'success' | 'error' }

export function Toast({ notice }: { notice: Notice }) {
  const [closed, close] = useState(false)
  const [hover, hovering] = useState(false)
  const [focused, focus] = useState(false)
  const success = notice.tone === 'success'
  useEffect(() => {
    if (closed || hover || focused) return
    const timer = window.setTimeout(() => close(true), success ? SUCCESS_TOAST_MS : ERROR_TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [closed, hover, focused, success])
  return (
    <div
      className="toast"
      data-tone={notice.tone}
      data-closed={closed}
      inert={closed}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') hovering(true)
      }}
      onPointerLeave={() => hovering(false)}
      onFocus={() => focus(true)}
      onBlur={() => focus(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close(true)
      }}
    >
      <span className="toast-icon">
        <Icon name={success ? 'check' : 'alert'} size={18} />
      </span>
      <span role={success ? 'status' : 'alert'} aria-atomic="true">
        {notice.message}
      </span>
      <button className="icon-button" aria-label="Закрыть уведомление" onClick={() => close(true)}>
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}
