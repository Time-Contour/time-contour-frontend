import { usePagedResource } from '../../hooks/usePagedResource'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  date,
  statuses,
  type Risk,
  type Task,
  type Note,
  type PageResult,
  type Detail,
  type Tree,
} from '../../api/workspace'
import { useProjectPath, useResource, useMutation } from '../../hooks/useWorkspace'
import {
  Workspace,
  Load,
  Submit,
  LoadMore,
  ExpandableList,
} from '../../components/projects/Workspace'
import { Button } from '../../components/ui/Button'
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Pencil,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react'
import { TaskStatus, TaskCode, RelatedTask, BackLink } from '../../components/projects/TaskList'
import { Risks } from '../risks/RisksPage'
import { RiskBadges } from '../../components/projects/RiskBadges'
import { AnalysisStatus } from '../../components/projects/AnalysisStatus'
import { TaskEditor, RelatedSearch } from './TaskEditor'
import { useAppLayout } from '../../layouts/useAppLayout'
import { usePresence } from '../../hooks/usePresence'

function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function Comments({ task, tree, refresh }: { task: Task; tree: Tree; refresh: () => void }) {
  const url = useProjectPath() + '/tasks/' + task.id + '/comments'
  const [key, reset] = useState(() => crypto.randomUUID())
  const notes = usePagedResource<PageResult<Note>>(url)
  const action = useMutation()
  const names = new Map(tree.members.map((m) => [m.userId, m.name]))
  return (
    <section className="panel tc-card comments-card">
      <div className="section-heading">
        <h2>Комментарии</h2>
        {!!notes.data?.total && <span className="table-count">{notes.data.total}</span>}
      </div>
      {notes.data?.items.length ? (
        <div className="tc-notes">
          {notes.data.items.map((n) => {
            const author = names.get(n.authorUserId) ?? 'Бывший участник'
            return (
              <article className="tc-note tc-page-item" key={n.id}>
                <span className="avatar avatar-tiny" aria-hidden="true">
                  {initialsOf(author)}
                </span>
                <div className="tc-note-body">
                  <small>
                    <strong>{author}</strong> · {date(n.createdAt)}
                  </small>
                  <p>{n.text}</p>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        !notes.loading && !notes.error && <p className="tc-empty-note">Нет комментариев</p>
      )}
      <LoadMore {...notes} />
      {task.actions.includes('comment') && (
        <form
          className="comment-form"
          key={key}
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            const data = Object.fromEntries(Array.from(form.entries(), ([k, v]) => [k, v || null]))
            void action.save(
              url,
              'POST',
              { ...data, requestId: key },
              () => {
                reset(crypto.randomUUID())
                notes.reload()
                refresh()
              },
              'Комментарий добавлен',
            )
          }}
        >
          <label className="field">
            Сообщение
            <textarea
              required
              name="text"
              maxLength={3000}
              placeholder="Добавьте комментарий к задаче"
            />
          </label>
          <div className="comment-form-actions">
            <Submit state={action} label="Отправить" />
          </div>
        </form>
      )}
    </section>
  )
}

function TaskRisk({ task }: { task: Task }) {
  const { selectedProject: p } = useAppLayout()
  const path = useProjectPath()
  const preview = useResource<Pick<Risk, 'id' | 'title' | 'severity' | 'status'>[]>(
    p?.role ? path + '/tasks/' + task.id + '/risks/preview' : null,
  )
  const risk = preview.data?.[0]
  return (
    <section className="panel tc-card tc-forecast">
      <div className="tc-row tc-forecast-head">
        <h2>
          {risk ? <ShieldAlert size={19} aria-hidden /> : <Sparkles size={19} aria-hidden />}
          AI-риск
        </h2>
        {risk && <RiskBadges severity={risk.severity} status={risk.status} />}
      </div>
      {!p?.role ? (
        <small>Прогноз доступен участникам проекта.</small>
      ) : preview.error || !preview.data ? (
        <Load state={preview} />
      ) : risk ? (
        <div className="tc-row tc-forecast-row">
          <strong>{risk.title}</strong>
          <Link className="tc-action" to={'/risks?task=' + task.id + '&risk=' + risk.id}>
            Перейти к риску <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      ) : (
        <div className="tc-row tc-forecast-row">
          <small>
            {task.aiStatus === 'ANALYZED' ? 'AI не выявил рисков' : 'Прогноза пока нет'}
          </small>
          <AnalysisStatus status={task.aiStatus} />
        </div>
      )}
      {p?.role && task.aiAnalyzedAt && (
        <small className="tc-forecast-meta">
          Проверено <time dateTime={task.aiAnalyzedAt}>{date(task.aiAnalyzedAt, p.timezone)}</time>
        </small>
      )}
    </section>
  )
}

function Card() {
  const path = useProjectPath()
  const { taskId } = useParams()
  const { selectedProject: p } = useAppLayout()
  const url = path + '/tasks/' + taskId
  const detail = useResource<Detail>(url)
  const structure = useResource<Tree>(path + '/organization')
  const [editing, edit] = useState(false)
  const editorPresence = usePresence(editing)
  const [history, show] = useState(false)
  const action = useMutation()
  const navigate = useNavigate()
  const data = detail.data,
    tree = structure.data
  if (!data || !tree)
    return (
      <>
        <Load state={detail} />
        <Load state={structure} />
      </>
    )
  const t = data.task
  const can = (name: string) => t.actions.includes(name)
  const dept = tree.departments.find((d) => d.id === t.departmentId)
  const owner = tree.members.find((m) => m.id === t.assigneeMemberId)
  const reload = detail.reload
  return (
    <div className="tc-stack task-page">
      <BackLink to="/tasks" label="К задачам" />
      <Load state={detail} />
      <section className="panel tc-card task-hero">
        <div className="task-hero-top">
          <small className="task-hero-meta">
            <TaskCode code={t.code} />
            <span aria-hidden="true">·</span>
            <span>{dept?.name ?? 'Без отдела'}</span>
          </small>
          <TaskStatus status={t.status} />
        </div>
        <h2 className="task-title">{t.title}</h2>
        {t.description && <p className="task-description">{t.description}</p>}
        <dl className="task-facts">
          <div>
            <dt>План</dt>
            <dd>
              <CalendarDays size={15} aria-hidden />
              <span>
                {t.plannedStart && date(t.plannedStart) + ' — '}
                {date(t.plannedEnd)}
              </span>
            </dd>
          </div>
          <div>
            <dt>Исполнитель</dt>
            <dd>
              <UserRound size={15} aria-hidden />
              <span>{owner?.name ?? 'Не назначен'}</span>
            </dd>
          </div>
          {t.location && (
            <div>
              <dt>Место работ</dt>
              <dd>
                <MapPin size={15} aria-hidden />
                <span>{t.location}</span>
              </dd>
            </div>
          )}
        </dl>
        {(can('edit') || can('assign') || can('status')) && (
          <div className="task-hero-footer">
            {can('edit') && (
              <div className="task-hero-actions">
                <Button secondary onClick={() => edit(true)}>
                  <Pencil size={15} aria-hidden /> Изменить задачу
                </Button>
                <Button
                  secondary
                  className="button-danger"
                  disabled={action.pending}
                  onClick={() => {
                    if (confirm('Удалить задачу «' + t.title + '»?'))
                      void action.save(
                        url,
                        'DELETE',
                        undefined,
                        () => navigate('/tasks'),
                        'Задача удалена',
                      )
                  }}
                >
                  <Trash2 size={15} aria-hidden /> Удалить
                </Button>
              </div>
            )}
            {(can('assign') || can('status')) && (
              <div className="task-controls">
                {can('assign') && (
                  <form
                    className="task-assign-form"
                    key={'assign' + t.version}
                    onSubmit={(e) => {
                      e.preventDefault()
                      void action.save(
                        url + '/assignee',
                        'PUT',
                        {
                          assigneeMemberId: new FormData(e.currentTarget).get('member') || null,
                          version: t.version,
                        },
                        reload,
                        'Исполнитель обновлён',
                      )
                    }}
                  >
                    <label className="field">
                      Назначить исполнителя
                      <select
                        name="member"
                        defaultValue={t.assigneeMemberId ?? ''}
                        required={p?.role === 'BRIGADIER' && !p.admin}
                      >
                        <option value="">Не назначен</option>
                        {tree.members
                          .filter(
                            (m) => data.assignees.includes(m.id) || m.id === t.assigneeMemberId,
                          )
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                      </select>
                    </label>
                    <Button type="submit" disabled={action.pending}>
                      Назначить
                    </Button>
                  </form>
                )}
                {can('status') && (
                  <form
                    className="task-status-form"
                    key={t.version}
                    onSubmit={(e) => {
                      e.preventDefault()
                      void action.save(
                        url + '/status',
                        'PATCH',
                        {
                          ...Object.fromEntries(new FormData(e.currentTarget)),
                          version: t.version,
                        },
                        reload,
                      )
                    }}
                  >
                    <label className="field">
                      Статус
                      <select name="status" defaultValue={t.status}>
                        {Object.entries(statuses).map(([status, title]) => (
                          <option key={status} value={status}>
                            {title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button type="submit" disabled={action.pending}>
                      Сохранить статус
                    </Button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
        {editorPresence.mounted && (
          <TaskEditor
            task={t}
            tree={tree}
            allowed={tree.departments
              .filter((d) => tree.manageDepartments || d.id === t.departmentId)
              .map((d) => d.id)}
            closing={editorPresence.closing}
            close={() => edit(false)}
            done={() => {
              edit(false)
              reload()
            }}
          />
        )}
      </section>
      {(data.related.length > 0 || can('edit')) && (
        <section className="panel tc-card task-related">
          <h2>Связанные задачи</h2>
          <ExpandableList
            pageSize={tree.pageSize}
            items={data.related.map((r) => (
              <div key={r.id} className="tc-row tc-related-row">
                <RelatedTask task={r} />
                {can('edit') && (
                  <Button
                    secondary
                    disabled={action.pending}
                    onClick={() =>
                      void action.save(url + '/relations/' + r.id, 'DELETE', undefined, reload)
                    }
                  >
                    Убрать связь
                  </Button>
                )}
              </div>
            ))}
          />
          {can('edit') && (
            <RelatedSearch
              omit={[t.id, ...data.related.map((r) => r.id)]}
              choose={(r) =>
                void action.save(
                  url + '/relations',
                  'POST',
                  { relatedTaskId: r.id },
                  reload,
                  'Связь добавлена',
                )
              }
            />
          )}
        </section>
      )}
      <TaskRisk task={t} key={t.id + ':' + t.version} />
      <Comments key={t.id} task={t} tree={tree} refresh={reload} />
      {p?.role && (
        <details
          className="panel tc-card task-history"
          onToggle={(e) => show(e.currentTarget.open)}
        >
          <summary>История AI-рисков</summary>
          {history && <Risks task={t.id} />}
        </details>
      )}
    </div>
  )
}
export function TaskPage() {
  return (
    <Workspace>
      <Card />
    </Workspace>
  )
}
