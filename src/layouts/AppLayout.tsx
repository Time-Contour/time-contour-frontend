import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { profileInitials } from '../api/profile-display'
import { getProject, getProjects, roleLabels, type ProjectView } from '../api/construction'
import { pageTitle } from '../app/navigation'
import { logout } from '../auth/session'
import { Logo } from '../components/brand/Logo'
import { SiteFooter } from '../components/brand/SiteFooter'
import { PrimaryNavigation } from './PrimaryNavigation'
import { useUserProfile } from '../hooks/useUserProfile'
import { DIALOG_EXIT_MS } from '../hooks/usePresence'
import { Sidebar } from './Sidebar'
import { Icon } from '../components/ui/Icon'
import { LoadMoreButton } from '../components/ui/LoadMoreButton'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { AmbientBackground } from '../components/background/AmbientBackground'
import { NavigationSearch } from './NavigationSearch'
import { Toast, type Notice } from '../components/ui/Toast'
import { NotificationCenter } from '../notifications/NotificationCenter'

const PROJECT_ROUTES = ['/home', '/tasks', '/risks', '/reports', '/organization']

function isProjectRoute(path: string) {
  return PROJECT_ROUTES.some((prefix) => path === prefix || path.startsWith(prefix + '/'))
}

export function AppLayout() {
  const route = useLocation().pathname
  const navigate = useNavigate()
  const [pendingQuestion, setPendingQuestion] = useState('')
  const assistant = route === '/assistant' || route === '/assistant/'
  const projectScoped = isProjectRoute(route)
  const {
    profile: user,
    loading: profileLoading,
    error: profileError,
    reload: reloadProfile,
  } = useUserProfile()
  const [toast, setToast] = useState<Notice>()
  const notify = useCallback((message: string, tone: Notice['tone'] = 'error') => {
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, message, tone }))
  }, [])
  const [projects, setProjects] = useState<ProjectView[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [projectLoading, setProjectLoading] = useState(true)
  const [projectError, setProjectError] = useState('')
  const [projectPaging, setProjectPaging] = useState({ page: 0, count: 0, total: 0 })
  const [projectMoreLoading, setProjectMoreLoading] = useState(false)
  const selectedRef = useRef<string | null>(null)
  const moreBusy = useRef(false)
  const loadedProjectPage = useRef(0)
  const refreshingProjects = useRef(false)
  const drawer = useRef<HTMLDialogElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [drawerClosing, setDrawerClosing] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerTimer = useRef<number | undefined>(undefined)
  const drawerClosingRef = useRef(false)

  const closeDrawer = useCallback(() => {
    const element = drawer.current
    if (!element?.open || drawerClosingRef.current) return
    drawerClosingRef.current = true
    setDrawerClosing(true)
    drawerTimer.current = window.setTimeout(() => {
      if (element.open) element.close()
      drawerClosingRef.current = false
      setDrawerClosing(false)
    }, DIALOG_EXIT_MS)
  }, [])

  useEffect(
    () => () => {
      if (drawerTimer.current) window.clearTimeout(drawerTimer.current)
    },
    [],
  )

  const openDrawer = () => {
    if (drawerTimer.current) window.clearTimeout(drawerTimer.current)
    drawerClosingRef.current = false
    setDrawerClosing(false)
    setDrawerOpen(true)
    drawer.current?.showModal()
  }

  const latestLoad = useRef(0)
  const loadProjects = useCallback(async (userId: string) => {
    const sequence = ++latestLoad.current
    refreshingProjects.current = true
    setProjectLoading(true)
    setProjectError('')
    try {
      const response = await getProjects(userId)
      const items = [...response.items]
      let count = response.items.length
      let total = response.total
      let page = 0
      // Обновляем только те страницы, которые пользователь уже открывал.
      while (page < loadedProjectPage.current && count < total) {
        const next = await getProjects(userId, page + 1)
        if (sequence !== latestLoad.current) return
        if (!next.items.length) break
        page++
        count += next.items.length
        total = next.total
        items.push(...next.items)
      }
      // Выбранный объект остаётся доступным, даже если он вне первой страницы.
      const current = selectedRef.current
      if (current && !items.some((project) => project.id === current)) {
        const selected = await getProject(current).catch(() => null)
        if (selected) items.push(selected)
      }
      if (sequence !== latestLoad.current) return
      setProjects([...new Map(items.map((item) => [item.id, item])).values()])
      loadedProjectPage.current = page
      setProjectPaging({ page, count, total })
      const next =
        current && items.some((project) => project.id === current)
          ? current
          : (items[0]?.id ?? null)
      selectedRef.current = next
      setSelectedProjectId(next)
    } catch (error) {
      if (sequence !== latestLoad.current) return
      setProjectError(error instanceof Error ? error.message : 'Не удалось загрузить проекты.')
    } finally {
      if (sequence === latestLoad.current) {
        refreshingProjects.current = false
        setProjectLoading(false)
      }
    }
  }, [])

  const reloadProjects = useCallback(
    () => (user?.id ? loadProjects(user.id) : Promise.resolve()),
    [loadProjects, user],
  )
  const selectProject = useCallback(
    (projectId: string) => {
      selectedRef.current = projectId
      if (projects.some((project) => project.id === projectId)) {
        setSelectedProjectId(projectId)
        return
      }
      void getProject(projectId)
        .then((project) => {
          if (selectedRef.current !== projectId) return
          setProjects((items) => [...items.filter((item) => item.id !== project.id), project])
          setSelectedProjectId(projectId)
        })
        .catch(() => notify('Не удалось открыть проект.'))
    },
    [projects, notify],
  )
  const loadMoreProjects = async () => {
    if (
      !user?.id ||
      moreBusy.current ||
      refreshingProjects.current ||
      projectPaging.count >= projectPaging.total
    )
      return
    moreBusy.current = true
    setProjectMoreLoading(true)
    const sequence = latestLoad.current
    try {
      const next = await getProjects(user.id, projectPaging.page + 1)
      if (sequence !== latestLoad.current) return
      setProjects((items) => [
        ...new Map([...items, ...next.items].map((project) => [project.id, project])).values(),
      ])
      loadedProjectPage.current = projectPaging.page + 1
      setProjectPaging({
        page: projectPaging.page + 1,
        count: next.items.length ? projectPaging.count + next.items.length : next.total,
        total: next.total,
      })
      setProjectError('')
    } catch {
      setProjectError('Не удалось загрузить следующие проекты.')
    } finally {
      moreBusy.current = false
      setProjectMoreLoading(false)
    }
  }
  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null

  useEffect(() => {
    if (!user?.id) return
    void Promise.resolve().then(() => {
      setProjects([])
      selectedRef.current = null
      loadedProjectPage.current = 0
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
      if (!mobile.matches) {
        if (drawerTimer.current) window.clearTimeout(drawerTimer.current)
        drawerClosingRef.current = false
        setDrawerClosing(false)
        setDrawerOpen(false)
        drawer.current?.close()
      }
    }
    mobile.addEventListener('change', closeOnDesktop)
    return () => mobile.removeEventListener('change', closeOnDesktop)
  }, [])

  useLayoutEffect(() => {
    const element = drawer.current
    if (element?.open) {
      if (drawerTimer.current) window.clearTimeout(drawerTimer.current)
      drawerClosingRef.current = false
      element.close()
      setDrawerClosing(false)
      setDrawerOpen(false)
    }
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
        data-closing={drawerClosing ? 'true' : undefined}
        onCancel={(event) => {
          event.preventDefault()
          closeDrawer()
        }}
        onClick={(event) => {
          if (
            event.target === event.currentTarget ||
            (event.target instanceof Element && event.target.closest('a'))
          )
            closeDrawer()
        }}
        onClose={() => {
          if (drawerTimer.current) window.clearTimeout(drawerTimer.current)
          drawerClosingRef.current = false
          setDrawerClosing(false)
          setDrawerOpen(false)
          if (menuButton.current?.getClientRects().length)
            menuButton.current.focus({ preventScroll: true })
        }}
      >
        <div className="drawer-inner">
          <button
            className="icon-button drawer-close"
            aria-label="Закрыть меню"
            onClick={closeDrawer}
          >
            <Icon name="close" />
          </button>
          <Sidebar
            worker={selectedProject?.role === 'WORKER'}
            user={user}
            loading={profileLoading}
            notify={notify}
          />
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
            onClick={openDrawer}
            aria-label="Открыть меню"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
          >
            <Icon name="menu" />
          </button>
          <Link className="topbar-brand" to="/home">
            <Logo />
          </Link>
          <PrimaryNavigation />
          <div className="topbar-end">
            <NavigationSearch />
            <NotificationCenter onError={notify} />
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
          key={
            assistant || route === '/home' || route === '/home/'
              ? route
              : route + selectedProjectId + selectedProject?.role + selectedProject?.departmentId
          }
          id="main-content"
          className={assistant ? 'main-content assistant-layout' : 'main-content'}
          tabIndex={-1}
        >
          {!assistant && (
            <header className="page-header">
              <div className="page-header-main">
                <nav className="workspace-context" aria-label="Навигационная цепочка">
                  <Icon name="home" size={14} />
                  Контур сроков
                  <Icon name="chevron" size={12} />
                  <span>{pageTitle(route)}</span>
                </nav>
                <div className="page-heading">
                  <div>
                    <h1>{pageTitle(route)}</h1>
                    {route === '/profile' && (
                      <p>Личные данные, безопасность и настройки вашего аккаунта.</p>
                    )}
                  </div>
                </div>
              </div>
              {projectScoped && (
                <div className="project-context-bar">
                  <label htmlFor="active-project">Объект</label>
                  {projectLoading && !projects.length ? (
                    <span className="muted">Загружаем проекты…</span>
                  ) : projects.length > 0 ? (
                    <>
                      <select
                        id="active-project"
                        value={selectedProjectId ?? ''}
                        onChange={(event) => {
                          selectProject(event.target.value)
                          if (route.startsWith('/tasks/')) navigate('/tasks')
                          if (route === '/risks') navigate('/risks', { replace: true })
                        }}
                      >
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                      {projectPaging.count < projectPaging.total && (
                        <LoadMoreButton
                          compact
                          label="Показать ещё проекты"
                          loading={projectMoreLoading}
                          onClick={() => void loadMoreProjects()}
                        />
                      )}
                      {selectedProject && (
                        <span className="project-role">
                          {selectedProject.role
                            ? roleLabels[selectedProject.role]
                            : 'Администратор'}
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
            </header>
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
              pendingQuestion,
              setPendingQuestion,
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
              projectTotal: projectPaging.total,
              reloadProjects,
            }}
          />
          {!assistant && <SiteFooter />}
        </main>
      </div>
      {toast && <Toast key={toast.id} notice={toast} />}
    </div>
  )
}
