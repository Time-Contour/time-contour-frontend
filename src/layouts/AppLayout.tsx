import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import type { Identity } from '../auth/session'
import { initials } from '../auth/identity'
import { pageTitle } from '../app/navigation'
import { useDensity } from '../hooks/useDensity'
import { Sidebar } from './Sidebar'
import { Icon } from '../components/ui/Icon'
import { Toast } from '../components/ui/Toast'
export function AppLayout({ user }: { user: Identity }) {
  const route = useLocation().pathname
  const navigate = useNavigate()
  const title = pageTitle(route)
  const [density, setDensity] = useDensity()
  const [toast, notify] = useState('')
  const closeToast = useCallback(() => notify(''), [])
  const drawer = useRef<HTMLDialogElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    drawer.current?.close()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [route])
  return (
    <div className={`app-shell density-${density}`}>
      <a className="skip-link" href="#main-content">
        Перейти к содержимому
      </a>
      <aside className="sidebar">
        <Sidebar user={user} notify={notify} />
      </aside>
      <dialog
        ref={drawer}
        className="mobile-drawer"
        aria-label="Меню навигации"
        onClick={(e) => {
          if (e.target === e.currentTarget) drawer.current?.close()
        }}
        onClose={() => menuButton.current?.focus()}
      >
        <div className="drawer-inner">
          <button
            className="icon-button drawer-close"
            aria-label="Закрыть меню"
            onClick={() => drawer.current?.close()}
          >
            <Icon name="close" />
          </button>
          <Sidebar user={user} notify={notify} />
        </div>
      </dialog>
      <div className="main-layout">
        <header className="topbar">
          <div className="topbar-start">
            <button
              ref={menuButton}
              className="icon-button mobile-menu-button"
              onClick={() => drawer.current?.showModal()}
              aria-label="Открыть меню"
            >
              <Icon name="menu" />
            </button>
            <span className="breadcrumb">
              Рабочее пространство
              <Icon name="chevron" size={13} />
              <span>{title}</span>
            </span>
          </div>
          <div className="topbar-end">
            <span className="topbar-date">
              <Icon name="calendar" size={16} />
              {new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' }).format(new Date())}
            </span>
            <span className="topbar-divider" />
            <button
              className="avatar avatar-top"
              aria-label="Личный кабинет"
              onClick={() => navigate('/profile')}
            >
              {initials(user)}
            </button>
          </div>
        </header>
        <main id="main-content" className="main-content" tabIndex={-1}>
          <div className="page-heading">
            <div>
              <h1>{title}</h1>
              <p>
                {route === '/home'
                  ? 'Всё, что нужно для спокойной и слаженной работы.'
                  : route === '/profile'
                    ? 'Ваш профиль и настройки рабочего пространства.'
                    : 'Рабочее пространство вашей команды.'}
              </p>
            </div>
          </div>
          <Outlet context={{ user, density, setDensity, notify }} />
          <footer className="page-footer">
            <span>© {new Date().getFullYear()} Контур сроков</span>
          </footer>
        </main>
      </div>
      <Toast message={toast} onClose={closeToast} />
    </div>
  )
}
