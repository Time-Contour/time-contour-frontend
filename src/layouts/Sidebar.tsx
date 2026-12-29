import { Link, NavLink } from 'react-router-dom'
import { navigation } from '../app/navigation'
import { logout } from '../auth/session'
import type { UserProfile } from '../api/users'
import { profileName, profileInitials } from '../api/profile-display'
import { Logo } from '../components/brand/Logo'
import { Icon } from '../components/ui/Icon'

type SidebarProps = {
  worker: boolean
  user: UserProfile | null
  loading: boolean
  notify: (message: string) => void
}
export function Sidebar({ user, loading, notify, worker }: SidebarProps) {
  return (
    <>
      <Link className="sidebar-brand" to="/home">
        <Logo />
      </Link>
      <div className="workspace-switch">
        <span className="workspace-mark">КС</span>
        <div>
          <strong>Рабочее пространство</strong>
          <span>Контур сроков</span>
        </div>
      </div>
      <nav aria-label="Основная навигация">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
          >
            <Icon name={item.icon} size={22} />
            <span>
              {item.path === '/tasks' && worker
                ? 'Мои задачи'
                : item.path === '/home'
                  ? 'Проекты'
                  : item.label}
            </span>
          </NavLink>
        ))}
        <NavLink
          to="/profile"
          className={({ isActive }) => `nav-item profile-nav ${isActive ? 'is-active' : ''}`}
        >
          <Icon name="user" size={21} />
          <span>Личный кабинет</span>
        </NavLink>
      </nav>
      <div className="sidebar-bottom">
        <div className="account-row">
          <NavLink
            className={({ isActive }) => `account-link ${isActive ? 'account-selected' : ''}`}
            to="/profile"
            aria-label="Открыть личный кабинет"
          >
            <span className="avatar avatar-small">{profileInitials(user)}</span>
            <span className="account-copy">
              <strong>{loading && !user ? 'Загрузка профиля…' : profileName(user)}</strong>
              <small>{user?.email || 'Личный кабинет'}</small>
            </span>
          </NavLink>
          <button
            className="icon-button sidebar-logout"
            aria-label="Выйти из аккаунта"
            title="Выйти из аккаунта"
            onClick={() =>
              void logout().catch(() => notify('Не удалось завершить выход. Повторите попытку.'))
            }
          >
            <Icon name="logout" size={16} />
          </button>
        </div>
      </div>
    </>
  )
}
