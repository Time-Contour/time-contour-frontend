import { profileName, profileInitials } from '../../api/profile-display'
import { Icon } from '../../components/ui/Icon'
import { Button } from '../../components/ui/Button'
import type { AccountAction } from '../../auth/session'
import type { UserProfile } from '../../api/users'
type ActionProps = {
  user: UserProfile | null
  pending: boolean
  action: (name: AccountAction) => Promise<void>
}

export function ProfileDetails({ user, pending, action }: ActionProps) {
  const name = profileName(user)
  return (
    <section className="panel profile-panel">
      <div className="profile-identity">
        <span className="avatar avatar-large">{profileInitials(user)}</span>
        <div>
          <h2>{name}</h2>
          <p>{user?.email || 'Почта не указана'}</p>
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
            <input value={user?.firstName || ''} readOnly placeholder="Не указано" />
          </label>
          <label className="field">
            Фамилия
            <input value={user?.lastName || ''} readOnly placeholder="Не указана" />
          </label>
        </div>
        <label className="field">
          Электронная почта
          <span className="input-icon">
            <Icon name="mail" />
            <input value={user?.email || ''} readOnly placeholder="Не указана" />
          </span>
        </label>
        <p className="field-hint">
          <Icon name="lock" size={14} />
          Данные профиля доступны для просмотра.
        </p>
      </div>
      <div className="panel-footer">
        <span className="muted">Настройки учётной записи</span>
        <Button disabled={pending} onClick={() => void action('UPDATE_PROFILE')}>
          Редактировать аккаунт
          <Icon name="arrow" size={16} />
        </Button>
      </div>
    </section>
  )
}
