import { useNavigate } from 'react-router-dom'
import { useAppLayout } from '../../layouts/useAppLayout'
import { Icon } from '../../components/ui/Icon'
import { Timeline } from '../../components/illustrations/Timeline'
export function HomePage() {
  const { user } = useAppLayout()
  const navigate = useNavigate()
  return (
    <>
      <section className="welcome-panel">
        <div>
          <h2>
            {user.given_name ? `Здравствуйте, ${user.given_name}!` : 'Добро пожаловать в Контур.'}
          </h2>
          <p>
            От первого плана до последнего срока —<br className="desktop-break" />
            держите важное в поле зрения.
          </p>
          <button className="button" onClick={() => navigate('/profile')}>
            Мой личный кабинет
            <Icon name="arrow" size={17} />
          </button>
        </div>
        <Timeline />
      </section>
      <div className="home-grid">
        <section className="panel getting-started">
          <div className="section-heading">
            <h2>Начните с главного</h2>
            <span className="muted">Ваш аккаунт</span>
          </div>
          {(
            [
              {
                done: !!(user.given_name && user.family_name),
                icon: 'user',
                title: 'Расскажите о себе',
                text: 'Имя и фамилия помогут команде узнать вас.',
                tab: 'profile',
              },
              {
                done: !!user.email,
                icon: 'mail',
                title: 'Почта для входа',
                text: user.email || 'Добавьте адрес в настройках профиля.',
                tab: 'security',
              },
              {
                done: false,
                icon: 'shield',
                title: 'Проверьте безопасность',
                text: 'Управляйте паролем и данными для входа.',
                tab: 'security',
              },
            ] as const
          ).map((i) => (
            <div className="setup-row" key={i.icon}>
              <span className={`step-icon ${i.done ? 'step-done' : ''}`}>
                <Icon name={i.done ? 'check' : i.icon} />
              </span>
              <div>
                <h3>{i.title}</h3>
                <p>{i.text}</p>
              </div>
              <button
                className="icon-button"
                aria-label={i.title}
                onClick={() => {
                  navigate('/profile?tab=' + i.tab)
                }}
              >
                <Icon name="arrow" />
              </button>
            </div>
          ))}
        </section>
        <section className="panel workspace-panel">
          <div className="section-heading">
            <h2>Ваше пространство</h2>
            <Icon name="works" />
          </div>
          <div className="empty-illustration">
            <Icon name="works" size={32} />
          </div>
          <h3>Здесь начнётся ваша работа</h3>
          <p>Работы, команда и сроки появятся здесь после подключения рабочих разделов.</p>
          <button className="text-button" onClick={() => navigate('/works')}>
            Перейти к работам
            <Icon name="arrow" size={17} />
          </button>
        </section>
      </div>
      <div className="home-tip">
        <Icon name="shield" size={19} />
        <p>
          Данные аккаунта защищены.<span> Управляйте профилем и доступом в личном кабинете.</span>
        </p>
        <button className="text-button" onClick={() => navigate('/profile?tab=security')}>
          Настроить
          <Icon name="arrow" size={16} />
        </button>
      </div>
    </>
  )
}
