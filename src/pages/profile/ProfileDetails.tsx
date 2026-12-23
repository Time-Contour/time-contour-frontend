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
      <header className={`identity-banner${name.length > 36 ? ' identity-banner-long' : ''}`}>
        <span className="avatar avatar-large">{profileInitials(user)}</span>
        <div>
          <h2>{name}</h2>
          <p>{user?.email || 'Почта не указана'}</p>
          <span className="employee-badge">
            <Icon name="works" size={17} />
            Сотрудник
          </span>
        </div>
      </header>
      <div className="profile-fields">
        <div className="section-heading">
          <div>
            <h2>Личные данные</h2>
            <p className="muted">Основная информация, которая используется в системе.</p>
          </div>
        </div>
        <dl className="profile-data">
          <div>
            <dt>Имя</dt>
            <dd>{user?.firstName || 'Не указано'}</dd>
          </div>
          <div>
            <dt>Фамилия</dt>
            <dd>{user?.lastName || 'Не указана'}</dd>
          </div>
          <div className="profile-data-email">
            <dt>Электронная почта</dt>
            <dd>
              <Icon name="mail" size={20} />
              <span>{user?.email || 'Не указана'}</span>
            </dd>
          </div>
        </dl>
        <p className="profile-view-note">
          <Icon name="lock" size={17} />
          Данные доступны для просмотра. Для изменений откройте настройки аккаунта.
        </p>
      </div>
      <div className="panel-footer">
        <span className="profile-footer-note">
          <Icon name="lock" size={15} />
          Личные данные аккаунта
        </span>
        <Button disabled={pending} onClick={() => void action('UPDATE_PROFILE')}>
          Редактировать профиль
          <Icon name="arrow" size={20} />
        </Button>
      </div>
    </section>
  )
}
