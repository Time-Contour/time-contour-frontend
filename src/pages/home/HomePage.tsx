import { Link } from 'react-router-dom'
import { useAppLayout } from '../../layouts/useAppLayout'
import { navigation } from '../../app/navigation'
import { profileName } from '../../api/profile-display'
import { Icon } from '../../components/ui/Icon'
import { DeskClockCard } from '../../components/cards/DeskClockCard'
import { Loader } from '../../components/ui/Loader'

export function HomePage() {
  const { user, profileLoading } = useAppLayout()
  return (
    <>
      <div className="home-overview">
        <section className="panel overview-profile">
          <div className="section-heading">
            <h2>Ваш профиль</h2>
            <Link className="text-button" to="/profile">
              Открыть
              <Icon name="arrow" size={15} />
            </Link>
          </div>
          {profileLoading && !user ? (
            <div className="inline-loading">
              <Loader small />
              <span>Загружаем данные…</span>
            </div>
          ) : (
            <>
              <h3 className="overview-name">{profileName(user)}</h3>
              <p className="muted">{user?.email || 'Данные профиля пока недоступны'}</p>
              <dl className="overview-details">
                <div>
                  <dt>Имя</dt>
                  <dd>{user?.firstName || 'Не указано'}</dd>
                </div>
                <div>
                  <dt>Фамилия</dt>
                  <dd>{user?.lastName || 'Не указана'}</dd>
                </div>
              </dl>
            </>
          )}
        </section>
        <DeskClockCard />
      </div>
      <section className="panel workspace-index">
        <div className="section-heading">
          <div>
            <h2>Разделы пространства</h2>
            <p className="muted">Все инструменты проекта в одном месте.</p>
          </div>
          <span className="table-count">{navigation.length - 1} раздела</span>
        </div>
        <div className="workspace-table-head">
          <span>Раздел</span>
          <span>Доступность</span>
          <span />
        </div>
        {navigation
          .filter((item) => item.path !== '/home')
          .map((item) => (
            <Link className="workspace-row" key={item.path} to={item.path}>
              <span className="workspace-row-title">
                <Icon name={item.icon} size={18} />
                <strong>{item.label}</strong>
              </span>
              <span className="workspace-state">В разработке</span>
              <Icon name="arrow" size={16} />
            </Link>
          ))}
      </section>
      <div className="home-account-link">
        <Icon name="settings" size={16} />
        <p>Настройки профиля и оформления доступны в личном кабинете.</p>
        <Link to="/profile?tab=preferences">
          Настроить
          <Icon name="arrow" size={14} />
        </Link>
      </div>
    </>
  )
}
