import { Link, NavLink } from 'react-router-dom'
import { navigation } from '../app/navigation'
import { logout } from '../auth/session'
import type { Identity } from '../auth/session'
import { fullName, initials, roleName } from '../auth/identity'
import { Logo } from '../components/brand/Logo'
import { Icon } from '../components/ui/Icon'
type SidebarProps = { user: Identity; notify: (message: string) => void }
export function Sidebar({ user, notify }: SidebarProps) {
  return (
    <>
      <Link className="sidebar-brand" to="/home">
        <Logo />
      </Link>
      <p className="sidebar-caption">РАБОЧЕЕ ПРОСТРАНСТВО</p>
      <nav aria-label="Основная навигация">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
          >
            {({ isActive }) => (
              <>
                <Icon name={item.icon} />
                <span>{item.label}</span>
                {isActive && <span className="active-dot" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="workspace-note">
          <span className="workspace-dot" />
          <span>Контур сроков</span>
          <span className="workspace-version">v1.0</span>
        </div>
        <div className="sidebar-account">
          <NavLink
            className={({ isActive }) => `account-link ${isActive ? 'account-selected' : ''}`}
            to="/profile"
            aria-label="Открыть личный кабинет"
          >
            <span className="avatar avatar-small">{initials(user)}</span>
            <span className="account-copy">
              <strong>{fullName(user)}</strong>
              <small>{roleName(user)}</small>
            </span>
          </NavLink>
          <button
            className="icon-button logout-button"
            aria-label="Выйти из аккаунта"
            title="Выйти"
            onClick={() =>
              void logout().catch(() =>
                notify('Не удалось открыть страницу выхода. Повторите попытку.'),
              )
            }
          >
            <Icon name="logout" size={19} />
          </button>
        </div>
      </div>
    </>
  )
}
