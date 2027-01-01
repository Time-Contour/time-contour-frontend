import { DeleteAccount } from './DeleteAccount'
import { Icon } from '../../components/ui/Icon'
import { Button } from '../../components/ui/Button'
import type { AccountAction } from '../../auth/session'
import type { UserProfile } from '../../api/users'
type ActionProps = {
  user: UserProfile | null
  pending: boolean
  action: (name: AccountAction) => Promise<void>
}

export function SecuritySettings({ user, pending, action }: ActionProps) {
  return (
    <section className="panel security-main">
      <div className="section-heading">
        <div>
          <h2>Вход и безопасность</h2>
          <p className="muted">Управляйте доступом к своему аккаунту.</p>
        </div>
      </div>
      <div className="security-setting">
        <span className="setting-icon" aria-hidden="true">
          <Icon name="lock" size={20} />
        </span>
        <div>
          <h3>Пароль</h3>
          <p>Выберите надёжный пароль, который не используете в других сервисах.</p>
        </div>
        <Button secondary disabled={pending} onClick={() => void action('UPDATE_PASSWORD')}>
          Изменить пароль
          <Icon name="arrow" size={16} />
        </Button>
      </div>
      <div className="security-setting">
        <span className="setting-icon" aria-hidden="true">
          <Icon name="mail" size={20} />
        </span>
        <div>
          <h3>Электронная почта</h3>
          <p className="break-anywhere">{user?.email || 'Адрес не указан'}</p>
        </div>
        <Button secondary disabled={pending} onClick={() => void action('UPDATE_EMAIL')}>
          Изменить почту
          <Icon name="arrow" size={16} />
        </Button>
      </div>
      <div className="notice">
        <Icon name="info" size={18} />
        Если забудете пароль, обратитесь к администратору. Восстановление через почту отключено.
      </div>
      <DeleteAccount />
    </section>
  )
}
