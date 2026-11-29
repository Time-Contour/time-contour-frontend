import { useLocation, useNavigate } from 'react-router-dom'
import { navigation, pageTitle } from '../../app/navigation'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
export function WorkspacePage() {
  const route = useLocation().pathname
  const navigate = useNavigate()
  const title = pageTitle(route)
  return (
    <section className="panel empty-section">
      <div className="empty-illustration">
        <Icon name={navigation.find((i) => i.path === route)?.icon || 'info'} size={34} />
      </div>
      <h2>
        {route === '/works'
          ? 'Работы появятся здесь'
          : route === '/departments'
            ? 'Место для вашей команды'
            : route === '/risks'
              ? 'Важное — в поле зрения'
              : route === '/reports'
                ? 'От планов к результатам'
                : 'Такой страницы пока нет'}
      </h2>
      <p>
        Раздел «{title}» находится в разработке.
        <br />
        Здесь появятся инструменты для работы с командой и сроками.
      </p>
      <Button secondary onClick={() => navigate('/home')}>
        Вернуться на главную
        <Icon name="arrow" size={17} />
      </Button>
    </section>
  )
}
