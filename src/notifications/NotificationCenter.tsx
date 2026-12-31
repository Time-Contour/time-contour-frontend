import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../components/ui/Icon'
import { Loader } from '../components/ui/Loader'
import { LoadMoreButton } from '../components/ui/LoadMoreButton'
import { useNotifications } from './useNotifications'

const dateFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function NotificationCenter({ onError }: { onError: (message: string) => void }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const { status, items, total, unread, more, loadMore, load, cancel, markSeen } =
    useNotifications()

  useEffect(() => {
    if (!open || !panel.current) return
    const root = panel.current
    const observer = new IntersectionObserver(
      (entries) => {
        if (document.hidden) return
        const seen = entries
          .filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.1)
          .map((entry) => (entry.target as HTMLElement).dataset.notificationId)
          .filter((value): value is string => !!value)
        if (seen.length)
          void markSeen(seen).catch(() => onError('Не удалось обновить прочитанные уведомления.'))
      },
      { root, threshold: 0.1 },
    )
    const observeUnread = () => {
      observer.disconnect()
      if (!document.hidden)
        root
          .querySelectorAll('.notification-item.is-unread')
          .forEach((item) => observer.observe(item))
    }
    observeUnread()
    document.addEventListener('visibilitychange', observeUnread)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', observeUnread)
    }
  }, [open, items, markSeen, onError])

  return (
    <>
      <button
        className="icon-button notification-trigger"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? `Уведомления, непрочитанных: ${unread}` : 'Уведомления'}
        title="Уведомления"
      >
        <Icon name="bell" size={21} />
        {unread > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {unread}
          </span>
        )}
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        className="notification-panel"
        role="dialog"
        aria-labelledby={`${id}-title`}
        aria-busy={status === 'loading'}
        onToggle={(event) => {
          const isOpen = event.newState === 'open'
          setOpen(isOpen)
          if (isOpen) void load()
          else cancel()
        }}
      >
        <div className="notification-heading">
          <div>
            <h2 id={`${id}-title`}>Уведомления</h2>
            <p>
              {status === 'loading' && !items.length
                ? 'Загружаем уведомления…'
                : status === 'error'
                  ? 'Не удалось получить уведомления'
                  : unread
                    ? `Непрочитанных: ${unread}`
                    : 'Новых уведомлений нет'}
            </p>
          </div>
          <button
            className="icon-button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label="Закрыть уведомления"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        {status === 'loading' && !items.length ? (
          <div className="notification-empty" role="status">
            <Loader small />
            <p>Загрузка…</p>
          </div>
        ) : status === 'error' && !items.length ? (
          <div className="notification-empty" role="alert">
            <Icon name="info" size={30} />
            <h3>Не удалось загрузить уведомления</h3>
            <p>Повторите попытку чуть позже.</p>
            <button className="text-button" onClick={() => void load()}>
              Повторить
            </button>
          </div>
        ) : items.length > 0 ? (
          <ul className="notification-list">
            {items.map((item) => (
              <li
                key={item.id}
                data-notification-id={item.id}
                className={`tc-page-item notification-item notification-${item.kind || 'info'}${item.read ? '' : ' is-unread'}`}
              >
                <div className="notification-item-content">
                  <span className="notification-symbol">
                    <Icon
                      name={
                        item.kind === 'success' ? 'check' : item.kind === 'error' ? 'risk' : 'info'
                      }
                      size={18}
                    />
                  </span>
                  <div>
                    <p>{item.message}</p>
                    <time dateTime={item.createdAt}>
                      {dateFormat.format(new Date(item.createdAt))}
                    </time>
                  </div>
                </div>
              </li>
            ))}
            {more && (
              <li className="tc-load-more notification-pagination">
                <span>
                  Показано {items.length} из {total}
                </span>
                <LoadMoreButton
                  compact
                  loading={status === 'loading'}
                  retry={status === 'error'}
                  onClick={loadMore}
                />
              </li>
            )}
          </ul>
        ) : (
          <div className="notification-empty">
            <Icon name="bell" size={30} />
            <h3>Уведомлений пока нет</h3>
            <p>Новые уведомления появятся здесь.</p>
          </div>
        )}
      </div>
    </>
  )
}
