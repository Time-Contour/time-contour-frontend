import { Link } from 'react-router-dom'
import { Icon } from '../../components/ui/Icon'

export function NotFoundPage() {
  return (
    <section className="panel empty-section not-found-section">
      <Icon name="info" size={32} />
      <h2>Страница не найдена</h2>
      <p>Проверьте адрес или вернитесь к обзору проекта.</p>
      <Link className="button" to="/home">
        На главную
      </Link>
    </section>
  )
}
