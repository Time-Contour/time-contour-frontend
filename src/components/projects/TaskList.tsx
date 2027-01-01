import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCheck,
  CircleAlert,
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

function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function todayInZone(timezone: string) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

export function TaskStatus({ status }: { status: Task['status'] }) {
  const Icon = icons[status] ?? CircleDashed
  return (
    <span className="tc-status" data-status={status}>
      <Icon aria-hidden size={14} />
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
      <ArrowLeft size={16} aria-hidden />
      {label}
    </Link>
  )
}

export function OpenLink({ to, title }: { to: string; title: string }) {
  return (
    <Link className="tc-action" to={to} aria-label={'Перейти к задаче «' + title + '»'}>
      Перейти <ArrowRight size={15} aria-hidden />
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
      <Link2 aria-hidden size={17} />
      <span>
        <small>
          {caption && caption + ' · '}
          <TaskCode code={task.code} />
        </small>
        {task.title}
      </span>
      <ArrowRight aria-hidden size={16} />
    </Link>
  )
}

export function TaskList({
  items,
  tree,
  timezone,
}: {
  items: Task[]
  tree?: Tree
  timezone: string
}) {
  const members = new Map(tree?.members.map((m) => [m.id, m.name]))
  const units = new Map(tree?.departments.map((d) => [d.id, d.name]))
  const today = todayInZone(timezone)
  return (
    <div className="tc-list">
      <table aria-label="Список задач">
        <thead>
          <tr>
            <th scope="col">Задача</th>
            <th scope="col">Статус</th>
            <th scope="col">Исполнитель</th>
            <th scope="col">Срок</th>
            <th scope="col">
              <span className="tc-visually-hidden">Действие</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((t) => {
            const unit = units.get(t.departmentId)
            const assignee = t.assigneeMemberId ? (members.get(t.assigneeMemberId) ?? '—') : null
            const overdue =
              Boolean(t.plannedEnd) &&
              t.plannedEnd < today &&
              t.status !== 'COMPLETED' &&
              t.status !== 'ACCEPTED'
            return (
              <tr
                key={t.id}
                className="tc-page-item"
                data-status={t.status}
                data-overdue={overdue ? 'true' : undefined}
              >
                <th scope="row">
                  <small className="task-meta">
                    <TaskCode code={t.code} />
                    {unit && (
                      <>
                        {' · '}
                        <span>{unit}</span>
                      </>
                    )}
                  </small>
                  <strong>{t.title}</strong>
                  <small className="task-created">
                    Создана <time dateTime={t.createdAt}>{date(t.createdAt, timezone)}</time>
                  </small>
                </th>
                <td className="tc-state">
                  <TaskStatus status={t.status} />
                </td>
                <td className="tc-assignee">
                  <span className="tc-assignee-name">
                    {assignee ? (
                      <>
                        <span className="avatar avatar-tiny" aria-hidden="true">
                          {initialsOf(assignee)}
                        </span>
                        <span>{assignee}</span>
                      </>
                    ) : (
                      <>
                        <UserRound size={14} aria-hidden />
                        <span>Не назначен</span>
                      </>
                    )}
                  </span>
                </td>
                <td className={`tc-due${overdue ? ' is-overdue' : ''}`}>
                  <time dateTime={t.plannedEnd}>
                    <CalendarDays size={14} aria-hidden />
                    {date(t.plannedEnd)}
                  </time>
                  {overdue && (
                    <span className="tc-overdue">
                      <CircleAlert size={13} aria-hidden /> Просрочен
                    </span>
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
