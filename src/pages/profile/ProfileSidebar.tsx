import { Icon } from '../../components/ui/Icon'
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
  return (
    <aside className="profile-side">
      <section className="panel quick-actions">
        <h2>Управление аккаунтом</h2>
        <p className="quick-actions-intro">Пароль и способы входа.</p>
        <button disabled={pending} onClick={() => void action('UPDATE_PASSWORD')}>
          <span className="action-symbol">
            <Icon name="key" size={20} />
          </span>
          <span>
            <strong>Изменить пароль</strong>
            <small>Обновите пароль для входа</small>
          </span>
          <Icon name="chevron" size={18} />
        </button>
        <button disabled={pending} onClick={() => void action('UPDATE_EMAIL')}>
          <span className="action-symbol">
            <Icon name="mail" size={20} />
          </span>
          <span>
            <strong>Изменить почту</strong>
            <small>{user?.email || 'Управление адресом'}</small>
          </span>
          <Icon name="chevron" size={18} />
        </button>
        <p className="account-status">
          <Icon name="shield" size={16} />
          <span>
            {session.status === 'authenticated'
              ? 'Вход в аккаунт выполнен. Для изменения пароля или почты потребуется текущий пароль.'
              : 'Сессия завершена. Войдите снова.'}
          </span>
        </p>
      </section>
    </aside>
  )
}
