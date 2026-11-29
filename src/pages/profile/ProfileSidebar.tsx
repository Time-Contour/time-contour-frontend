import { Icon } from '../../components/ui/Icon'
import { currentSessionDetails, currentDevice } from '../../auth/session-details'
import { useAuth } from '../../auth/useAuth'
import type { UserProfile } from '../../api/users'
import type { AccountAction } from '../../auth/session'

type Props = {
  user: UserProfile | null
  pending: boolean
  action: (name: AccountAction) => Promise<void>
}
export function ProfileSidebar({ user, pending, action }: Props) {
  const session = useAuth()
  const details = currentSessionDetails()
  return (
    <aside className="profile-side">
      <section className="panel session-status">
        <span className="security-symbol">
          <Icon name="shield" size={32} />
        </span>
        <div>
          <h2>{session.status === 'authenticated' ? 'Вход выполнен' : 'Сессия завершена'}</h2>
          <p>Управляйте паролем и доступом к своему аккаунту.</p>
        </div>
      </section>
      <section className="panel quick-actions">
        <h2>Быстрые действия</h2>
        <button disabled={pending} onClick={() => void action('UPDATE_PASSWORD')}>
          <span className="action-symbol">
            <Icon name="key" size={23} />
          </span>
          <span>
            <strong>Изменить пароль</strong>
            <small>Обновите пароль для входа</small>
          </span>
          <Icon name="chevron" size={18} />
        </button>
        <button disabled={pending} onClick={() => void action('UPDATE_EMAIL')}>
          <span className="action-symbol">
            <Icon name="mail" size={23} />
          </span>
          <span>
            <strong>Электронная почта</strong>
            <small>{user?.email || 'Управление адресом'}</small>
          </span>
          <Icon name="chevron" size={18} />
        </button>
      </section>
      <section className="panel current-session">
        <h2>Текущая сессия</h2>
        <div className="session-device">
          <span className="action-symbol">
            <Icon name="monitor" size={23} />
          </span>
          <div>
            <strong>{currentDevice(navigator.userAgent)}</strong>
            <p>
              {details.authenticatedAt
                ? `Вход: ${new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(details.authenticatedAt))}`
                : 'Это устройство'}
            </p>
          </div>
          {details.authenticated && <span className="session-badge">Текущая</span>}
        </div>
      </section>
    </aside>
  )
}
