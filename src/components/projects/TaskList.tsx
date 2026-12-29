import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCheck,
  CircleDashed,
  CirclePause,
  Clock3,
  Eye,
  Link2,
  Play,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { date, statuses, type Task, type Tree } from '../../api/workspace'

const icons = {
  PLANNED: CalendarDays,
  OPEN: CircleDashed,
  READY: Play,
  IN_PROGRESS: Clock3,
  IN_REVIEW: Eye,
  ON_REVIEW: Eye,
  BLOCKED: CirclePause,
  COMPLETED: CheckCheck,
  ACCEPTED: CheckCheck,
}

export function TaskStatus({ status }: { status: Task['status'] }) {
  const Icon = icons[status] ?? CircleDashed
  return (
    <span className="tc-status" data-status={status}>
      <Icon aria-hidden size={15} />
      {statuses[status] ?? status}
    </span>
  )
}

export function TaskCode({ code }: { code: string }) {
  const legacy = /^D-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(code)
  return (
    <span className="tc-code" title={code}>
      {legacy ? code.slice(0, 10) : code}
    </span>
  )
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link className="tc-action tc-back" to={to}>
      <ArrowLeft size={17} aria-hidden />
      {label}
    </Link>
  )
}

export function OpenLink({ to, title }: { to: string; title: string }) {
  return (
    <Link className="tc-action" to={to} aria-label={'Перейти к задаче «' + title + '»'}>
      Перейти <ArrowRight size={16} aria-hidden />
    </Link>
  )
}

export function RelatedTask({
  task,
  caption,
}: {
  task: Pick<Task, 'id' | 'code' | 'title'>
  caption?: string
}) {
  return (
    <Link className="tc-related" to={'/tasks/' + task.id}>
      <Link2 aria-hidden size={18} />
      <span>
        <small>
          {caption && caption + ' · '}
          <TaskCode code={task.code} />
        </small>
        {task.title}
      </span>
      <ArrowRight aria-hidden size={17} />
    </Link>
  )
}

export function TaskList({
  items,
  tree,
  compact = false,
}: {
  items: Task[]
  tree?: Tree
  compact?: boolean
}) {
  const members = new Map(tree?.members.map((m) => [m.id, m.name]))
  const units = new Map(tree?.departments.map((d) => [d.id, d.name]))
  return (
    <div className="tc-list">
      <table
        aria-label={compact ? 'Ближайшие задачи' : 'Список задач'}
        className={compact ? 'tc-compact' : undefined}
      >
        <thead>
          <tr>
            <th scope="col">Задача</th>
            <th scope="col">Статус</th>
            {!compact && <th scope="col">Исполнитель</th>}
            <th scope="col">Срок</th>
            <th scope="col">
              <span className="tc-visually-hidden">Действие</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((t) => {
            const unit = units.get(t.departmentId)
            return (
              <tr key={t.id} className={compact ? undefined : 'tc-page-item'}>
                <th scope="row">
                  <small>
                    <TaskCode code={t.code} />
                    {unit && ' · ' + unit}
                  </small>
                  <strong>{t.title}</strong>
                </th>
                <td className="tc-state">
                  <TaskStatus status={t.status} />
                </td>
                {!compact && (
                  <td className="tc-assignee">
                    <span>
                      <UserRound size={15} aria-hidden />
                      {t.assigneeMemberId
                        ? (members.get(t.assigneeMemberId) ?? '—')
                        : 'Не назначен'}
                    </span>
                  </td>
                )}
                <td className="tc-due">
                  <time dateTime={t.plannedEnd}>
                    <CalendarDays size={15} aria-hidden />
                    {date(t.plannedEnd)}
                  </time>
                  {!compact && t.plannedVolume !== null && (
                    <div className="tc-volume">
                      <progress max="100" value={t.progress} aria-label="Выполнение" />
                      <small>
                        {t.completedVolume} из {t.plannedVolume} {t.unit}
                      </small>
                    </div>
                  )}
                </td>
                <td className="tc-go">
                  <OpenLink to={'/tasks/' + t.id} title={t.title} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
