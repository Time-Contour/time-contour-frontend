import { fullName, initials, roleName } from '../../auth/identity'
import { Icon } from '../../components/ui/Icon'
import { Button } from '../../components/ui/Button'
import type { Identity, AccountAction } from '../../auth/session'
type ActionProps = {
  user: Identity
  pending: boolean
  action: (name: AccountAction) => Promise<void>
}

export function ProfileDetails({ user, pending, action }: ActionProps) {
  const name = fullName(user),
    role = roleName(user)
  return (
    <section className="panel profile-panel">
      <div className="profile-identity">
        <span className="avatar avatar-large">{initials(user)}</span>
        <div>
          <h2>{name}</h2>
          <p>{user.email || 'Почта не указана'}</p>
          <span className="role-label">{role}</span>
        </div>
      </div>
      <div className="profile-fields">
        <div className="section-heading">
          <h3>Личные данные</h3>
          <span className="muted">Видны в вашем профиле</span>
        </div>
        <div className="two-fields">
          <label className="field">
            Имя
            <input value={user.given_name || ''} readOnly placeholder="Не указано" />
          </label>
          <label className="field">
            Фамилия
            <input value={user.family_name || ''} readOnly placeholder="Не указана" />
          </label>
        </div>
        <label className="field">
          Электронная почта
          <span className="input-icon">
            <Icon name="mail" />
            <input value={user.email || ''} readOnly placeholder="Не указана" />
          </span>
        </label>
        <p className="field-hint">
          <Icon name="lock" size={14} />
          Изменения сохраняются на защищённой странице аккаунта.
        </p>
      </div>
      <div className="panel-footer">
        <span className="muted">Поддерживайте данные актуальными</span>
        <Button disabled={pending} onClick={() => void action('UPDATE_PROFILE')}>
          Редактировать профиль
          <Icon name="arrow" size={16} />
        </Button>
      </div>
    </section>
  )
}
