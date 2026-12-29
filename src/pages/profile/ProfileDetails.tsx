import { profileName, profileInitials } from '../../api/profile-display'
import { useAppLayout } from '../../layouts/useAppLayout'
import { roleLabels } from '../../api/construction'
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
  const { selectedProject: p } = useAppLayout()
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
            {p?.role
              ? roleLabels[p.role]
              : user?.roleNames?.includes('ADMIN')
                ? 'Администратор'
                : 'Пользователь'}{' '}
            {p?.departmentName && ' · ' + p.departmentName}
          </span>
        </div>
      </header>
      <div className="profile-fields">
        <div className="section-heading">
          <div>
            <h2>Личные данные</h2>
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
      </div>
      <div className="panel-footer">
        <Button disabled={pending} onClick={() => void action('UPDATE_PROFILE')}>
          Редактировать профиль
          <Icon name="arrow" size={20} />
        </Button>
      </div>
    </section>
  )
}
