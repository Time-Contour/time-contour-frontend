import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { profileInitials } from '../api/profile-display'
import { pageTitle } from '../app/navigation'
import { useDensity } from '../hooks/useDensity'
import { useUserProfile } from '../hooks/useUserProfile'
import { Sidebar } from './Sidebar'
import { Icon } from '../components/ui/Icon'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { Toast } from '../components/ui/Toast'

export function AppLayout() {
  const route = useLocation().pathname
  const navigate = useNavigate()
  const [density, setDensity] = useDensity()
  const {
    profile: user,
    loading: profileLoading,
    error: profileError,
    reload: reloadProfile,
  } = useUserProfile()
  const [toast, notify] = useState('')
  const closeToast = useCallback(() => notify(''), [])
  const drawer = useRef<HTMLDialogElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 760px)')
    const closeOnDesktop = () => {
      if (!mobile.matches) drawer.current?.close()
    }
    mobile.addEventListener('change', closeOnDesktop)
    return () => mobile.removeEventListener('change', closeOnDesktop)
  }, [])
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
        <Sidebar user={user} loading={profileLoading} notify={notify} />
      </aside>
      <dialog
        ref={drawer}
        className="mobile-drawer"
        aria-label="Меню навигации"
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close()
        }}
        onClose={() => {
          if (menuButton.current?.getClientRects().length) menuButton.current.focus()
        }}
      >
        <div className="drawer-inner">
          <button
            className="icon-button drawer-close"
            aria-label="Закрыть меню"
            onClick={() => drawer.current?.close()}
          >
            <Icon name="close" />
          </button>
          <Sidebar user={user} loading={profileLoading} notify={notify} />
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
              Пространство
              <Icon name="chevron" size={12} />
              <span>{pageTitle(route)}</span>
            </span>
          </div>
          <div className="topbar-end">
            <time className="topbar-date">
              {new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short' }).format(new Date())}
            </time>
            <ThemeToggle />
            <button
              className="avatar avatar-top"
              aria-label="Личный кабинет"
              onClick={() => navigate('/profile')}
            >
              {profileInitials(user)}
            </button>
          </div>
        </header>
        <main id="main-content" className="main-content" tabIndex={-1}>
          <div className="page-heading">
            <div>
              <h1>{pageTitle(route)}</h1>
              <p>
                {route === '/profile'
                  ? 'Личные данные, доступ и настройки интерфейса.'
                  : route === '/home'
                    ? 'Профиль и разделы вашей рабочей среды.'
                    : 'Управление работами и сроками команды.'}
              </p>
            </div>
            {route === '/profile' && (
              <button
                className="button button-secondary"
                onClick={reloadProfile}
                disabled={profileLoading}
              >
                <Icon name="refresh" size={15} />
                Обновить данные
              </button>
            )}
          </div>
          {profileError && (
            <div className="notice notice-error profile-error" role="alert">
              <Icon name="info" size={18} />
              <span>{profileError}</span>
              <button className="text-button" onClick={reloadProfile}>
                Повторить
              </button>
            </div>
          )}
          <Outlet
            context={{
              user,
              profileLoading,
              profileError,
              reloadProfile,
              density,
              setDensity,
              notify,
            }}
          />
          <footer className="page-footer">
            <span>© {new Date().getFullYear()} Контур сроков</span>
          </footer>
        </main>
      </div>
      <Toast message={toast} onClose={closeToast} />
    </div>
  )
}
