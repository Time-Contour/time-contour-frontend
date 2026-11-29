import { Icon } from '../../components/ui/Icon'
import { useAppLayout } from '../../layouts/useAppLayout'
export function ServiceProfile() {
  const { user: backendUser, profileError: apiError, reloadProfile: reload } = useAppLayout()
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
              {Number.isFinite(Date.parse(backendUser.createdAt))
                ? new Intl.DateTimeFormat('ru', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }).format(new Date(backendUser.createdAt))
                : 'Не указана'}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="muted">Загружаем данные профиля…</p>
      )}
    </section>
  )
}
