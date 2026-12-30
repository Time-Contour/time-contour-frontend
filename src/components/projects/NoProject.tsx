import { useAppLayout } from '../../layouts/useAppLayout'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'

export function NoProject() {
  const { projectError, reloadProjects, user } = useAppLayout()
  return (
    <section className="panel empty-section">
      <Icon name="users" size={30} />
      <h2>{projectError ? 'Не удалось загрузить проекты' : 'Пока нет доступных проектов'}</h2>
      <p>
        {projectError
          ? 'Проверьте соединение и попробуйте ещё раз.'
          : user?.roleNames?.includes('ADMIN')
            ? 'Создайте первый проект в разделе «Обзор».'
            : 'Попросите руководителя найти ваш аккаунт в разделе «Структура проекта» и назначить должность. Затем обновите список.'}
      </p>
      <Button secondary onClick={() => void reloadProjects()}>
        <Icon name="refresh" size={16} /> Обновить список
      </Button>
    </section>
  )
}
