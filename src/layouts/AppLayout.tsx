import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { profileInitials } from '../api/profile-display'
import { navigation, pageTitle } from '../app/navigation'
import { logout } from '../auth/session'
import { Logo } from '../components/brand/Logo'
import { useDensity } from '../hooks/useDensity'
import { useUserProfile } from '../hooks/useUserProfile'
import { Sidebar } from './Sidebar'
import { Icon } from '../components/ui/Icon'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { AmbientBackground } from '../components/background/AmbientBackground'
import { NavigationSearch } from './NavigationSearch'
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
    const mobile = window.matchMedia('(max-width: 1180px)')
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
      <AmbientBackground />
      <a className="skip-link" href="#main-content">
        Перейти к содержимому
      </a>
      <dialog
        ref={drawer}
        className="mobile-drawer"
        aria-label="Меню навигации"
        onClick={(event) => {
          if (
            event.target === event.currentTarget ||
            (event.target instanceof Element && event.target.closest('a'))
          )
            drawer.current?.close()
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
          <div className="drawer-theme">
            <ThemeToggle />
          </div>
        </div>
      </dialog>
      <div className="main-layout">
        <header className="topbar">
          <button
            ref={menuButton}
            className="icon-button mobile-menu-button"
            onClick={() => drawer.current?.showModal()}
            aria-label="Открыть меню"
          >
            <Icon name="menu" />
          </button>
          <Link className="topbar-brand" to="/home">
            <Logo />
          </Link>
          <nav className="desktop-navigation" aria-label="Основная навигация">
            {[...navigation, { path: '/profile', label: 'Кабинет' }].map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => (isActive ? 'is-active' : '')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-end">
            <NavigationSearch />
            <ThemeToggle />
            <button
              className="avatar avatar-top"
              aria-label="Личный кабинет"
              onClick={() => navigate('/profile')}
            >
              {profileInitials(user)}
            </button>
            <button
              className="icon-button header-logout"
              aria-label="Выйти из аккаунта"
              title="Выйти из аккаунта"
              onClick={() =>
                void logout().catch(() => notify('Не удалось завершить выход. Повторите попытку.'))
              }
            >
              <Icon name="logout" size={19} />
            </button>
          </div>
        </header>
        <main key={route} id="main-content" className="main-content" tabIndex={-1}>
          <div className="workspace-context">
            <Icon name="home" size={14} />
            Контур сроков
            <Icon name="chevron" size={12} />
            <span>{pageTitle(route)}</span>
          </div>
          <div className="page-heading">
            <div>
              <h1>{pageTitle(route)}</h1>
              <p>
                {route === '/profile'
                  ? 'Личные данные, безопасность и настройки вашего аккаунта.'
                  : route === '/home'
                    ? 'Профиль и разделы вашей рабочей среды.'
                    : 'Управление работами и сроками команды.'}
              </p>
            </div>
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
