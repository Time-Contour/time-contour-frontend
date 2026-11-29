import { Icon } from '../../components/ui/Icon'
import type { AccountAction } from '../../auth/session'
import type { UserProfile } from '../../api/users'
import type { ProfileTab } from './profile-tabs'
type ProfileAsideProps = {
  user: UserProfile | null
  pending: boolean
  action: (name: AccountAction) => Promise<void>
  changeTab: (tab: ProfileTab) => void
}
export function ProfileAside({ user, pending, action, changeTab }: ProfileAsideProps) {
  return (
    <aside className="profile-aside">
      <section className="panel account-security">
        <h2>Безопасность аккаунта</h2>
        <button className="summary-row" onClick={() => changeTab('security')}>
          <Icon name="mail" />
          <span>
            <strong>Электронная почта</strong>
            <small>{user?.email || 'Не указана'}</small>
          </span>
          <Icon name="chevron" size={16} />
        </button>
        <button
          className="summary-row"
          onClick={() => void action('UPDATE_PASSWORD')}
          disabled={pending}
        >
          <Icon name="lock" />
          <span>
            <strong>Пароль</strong>
            <small>Управление паролем</small>
          </span>
          <Icon name="chevron" size={16} />
        </button>
      </section>
    </aside>
  )
}
