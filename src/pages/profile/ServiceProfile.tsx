import { Icon } from '../../components/ui/Icon'
import { useUserProfile } from '../../hooks/useUserProfile'
export function ServiceProfile() {
  const { profile: backendUser, error: apiError, reload } = useUserProfile()
  return (
    <section className="panel service-panel">
      <div className="section-heading">
        <h2>Профиль в сервисе</h2>
        <button className="icon-button" aria-label="Обновить данные профиля" onClick={reload}>
          <Icon name="refresh" size={17} />
        </button>
      </div>
      {apiError ? (
        <div className="notice notice-warning" role="status">
          <Icon name="info" size={18} />
          <span>{apiError}</span>
        </div>
      ) : backendUser ? (
        <dl className="service-data">
          <div>
            <dt>Электронная почта</dt>
            <dd>{backendUser.email}</dd>
          </div>
          <div>
            <dt>Дата регистрации</dt>
            <dd>
              {new Intl.DateTimeFormat('ru', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }).format(new Date(backendUser.createdAt))}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="muted">Загружаем данные профиля…</p>
      )}
    </section>
  )
}
