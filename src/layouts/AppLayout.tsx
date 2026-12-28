import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { profileInitials } from '../api/profile-display'
import { getProjects, type ProjectView } from '../api/construction'
import { navigation, pageTitle } from '../app/navigation'
import { logout } from '../auth/session'
import { Logo } from '../components/brand/Logo'
import { SiteFooter } from '../components/brand/SiteFooter'
import { useUserProfile } from '../hooks/useUserProfile'
import { Sidebar } from './Sidebar'
import { Icon } from '../components/ui/Icon'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { AmbientBackground } from '../components/background/AmbientBackground'
import { NavigationSearch } from './NavigationSearch'
import { Toast } from '../components/ui/Toast'
import { NotificationCenter } from '../notifications/NotificationCenter'

const roleLabels: Record<string, string> = {
  PROJECT_MANAGER: 'Руководитель проекта',
  FOREMAN: 'Прораб',
  BRIGADIER: 'Бригадир',
  DEPARTMENT_HEAD: 'Руководитель отдела',
  DEPARTMENT_MEMBER: 'Сотрудник отдела',
}

export function AppLayout() {
  const route = useLocation().pathname
  const navigate = useNavigate()
  const assistant = route === '/assistant' || route === '/assistant/'
  const {
    profile: user,
    loading: profileLoading,
    error: profileError,
    reload: reloadProfile,
  } = useUserProfile()
  const [toast, setToast] = useState('')
  const notify = useCallback((message: string) => setToast(message), [])
  const closeToast = useCallback(() => setToast(''), [])
  const [projects, setProjects] = useState<ProjectView[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [projectLoading, setProjectLoading] = useState(true)
  const [projectError, setProjectError] = useState('')
  const drawer = useRef<HTMLDialogElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)

  const loadProjects = useCallback(async (userId: string) => {
    setProjectLoading(true)
    setProjectError('')
    try {
      const items = await getProjects(userId)
      setProjects(items)
      setSelectedProjectId((current) =>
        current && items.some((project) => project.id === current)
          ? current
          : (items[0]?.id ?? null),
      )
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : 'Не удалось загрузить проекты.')
    } finally {
      setProjectLoading(false)
    }
  }, [])

  const reloadProjects = useCallback(
    () => (user?.id ? loadProjects(user.id) : Promise.resolve()),
    [loadProjects, user],
  )
  const selectProject = useCallback((projectId: string) => setSelectedProjectId(projectId), [])
  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null

  useEffect(() => {
    if (!user?.id) return
    void Promise.resolve().then(() => {
      setProjects([])
      setSelectedProjectId(null)
      return loadProjects(user.id)
    })
  }, [loadProjects, user?.id])

  useEffect(() => {
    if (!profileLoading && !user?.id) {
      void Promise.resolve().then(() => setProjectLoading(false))
    }
  }, [profileLoading, user?.id])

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
    <div className="app-shell">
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
            <NotificationCenter />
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
        <main
          key={route}
          id="main-content"
          className={assistant ? 'main-content assistant-layout' : 'main-content'}
          tabIndex={-1}
        >
          {!assistant && (
            <>
              <div className="workspace-context">
                <Icon name="home" size={14} />
                Контур сроков
                <Icon name="chevron" size={12} />
                <span>{pageTitle(route)}</span>
              </div>
              {route !== '/profile' && (
                <div className="project-context-bar">
                  <label htmlFor="active-project">Объект</label>
                  {projectLoading ? (
                    <span className="muted">Загружаем проекты…</span>
                  ) : projects.length > 0 ? (
                    <>
                      <select
                        id="active-project"
                        value={selectedProjectId ?? ''}
                        onChange={(event) => selectProject(event.target.value)}
                      >
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                      {selectedProject && (
                        <span className="project-role">
                          {roleLabels[selectedProject.role] ?? 'Участник проекта'}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="muted">{projectError || 'Нет доступных проектов'}</span>
                  )}
                  {projectError && (
                    <button className="text-button" onClick={() => void reloadProjects()}>
                      Повторить
                    </button>
                  )}
                </div>
              )}
              <div className="page-heading">
                <div>
                  <h1>{pageTitle(route)}</h1>
                  {route === '/profile' && (
                    <p>Личные данные, безопасность и настройки вашего аккаунта.</p>
                  )}
                </div>
              </div>
            </>
          )}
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
              notify,
              projects,
              selectedProjectId,
              selectedProject,
              selectProject,
              projectLoading,
              projectError,
              reloadProjects,
            }}
          />
          {!assistant && <SiteFooter />}
        </main>
      </div>
      <Toast message={toast} onClose={closeToast} />
    </div>
  )
}
