import { usePagedResource } from '../../hooks/usePagedResource'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  date,
  states,
  statuses,
  levels,
  riskStatuses,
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
import { ArrowRight, ShieldAlert, Sparkles } from 'lucide-react'
import { TaskStatus, TaskCode, RelatedTask, BackLink } from '../../components/projects/TaskList'
import { Risks } from '../risks/RisksPage'
import { TaskEditor, RelatedSearch } from './TaskEditor'
import { useAppLayout } from '../../layouts/useAppLayout'

function Comments({ task, tree, refresh }: { task: Task; tree: Tree; refresh: () => void }) {
  const url = useProjectPath() + '/tasks/' + task.id + '/comments'
  const [key, reset] = useState(() => crypto.randomUUID())
  const [volume, toggle] = useState(false)
  const notes = usePagedResource<PageResult<Note>>(url)
  const action = useMutation()
  const names = new Map(tree.members.map((m) => [m.userId, m.name]))
  return (
    <section className="panel tc-card">
      <h2>Комментарии</h2>
      {task.actions.includes('comment') && (
        <form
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
                toggle(false)

                notes.reload()
                refresh()
              },
              'Комментарий добавлен',
            )
          }}
        >
          <label>
            Сообщение
            <textarea required name="text" maxLength={3000} placeholder="Что сделано за смену?" />
          </label>
          {task.actions.includes('progress') && (
            <>
              <label className="tc-check">
                <input
                  type="checkbox"
                  checked={volume}
                  onChange={(e) => toggle(e.target.checked)}
                />
                Указать объём за смену
              </label>
              {volume && (
                <div className="tc-grid">
                  <label>
                    Объём, {task.unit}
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      inputMode="decimal"
                      name="completedVolumeDelta"
                      required
                    />
                  </label>
                  <label>
                    Дата смены
                    <input type="date" name="reportDate" />
                  </label>
                  <label>
                    Рабочих
                    <input type="number" name="workerCount" min="0" inputMode="numeric" />
                  </label>
                  <label>
                    Простой, ч
                    <input
                      type="number"
                      step="0.01"
                      name="downtimeHours"
                      min="0"
                      inputMode="decimal"
                    />
                  </label>
                  <label>
                    Причина простоя
                    <input name="downtimeReason" maxLength={300} />
                  </label>
                </div>
              )}
            </>
          )}
          <Submit state={action} label="Отправить" />
        </form>
      )}
      <Load state={notes} />
      {notes.data?.items.map((n) => (
        <article className="tc-note tc-page-item" key={n.id}>
          <small>
            {names.get(n.authorUserId) ?? 'Бывший участник'} · {date(n.createdAt)}
          </small>
          <p>{n.text}</p>
          {n.completedVolumeDelta !== null && (
            <small>
              +{n.completedVolumeDelta} {task.unit} · {date(n.reportDate)} · Рабочих{' '}
              {n.workerCount ?? '—'} · Простой {n.downtimeHours ?? '—'} ч {n.downtimeReason}
            </small>
          )}
        </article>
      ))}
      {!notes.data?.items.length && !notes.loading && !notes.error && (
        <small>Нет комментариев</small>
      )}
      <LoadMore {...notes} />
    </section>
  )
}
function TaskRisk({ task }: { task: Task }) {
  const { selectedProject: p } = useAppLayout()
  const path = useProjectPath()
  const preview = useResource<Pick<Risk, 'id' | 'title' | 'severity' | 'status'>[]>(
    p?.role ? path + '/tasks/' + task.id + '/risks/preview' : null,
  )
  const { reload } = preview
  useEffect(() => {
    if (!p?.role) return
    const refresh = () => {
      if (!document.hidden) reload()
    }
    const timer = setInterval(refresh, 300000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [p?.role, reload])
  const risk = preview.data?.[0]
  return (
    <section className="panel tc-card tc-forecast">
      <div className="tc-row">
        <h2>
          {risk ? <ShieldAlert size={20} aria-hidden /> : <Sparkles size={20} aria-hidden />}AI-риск
        </h2>
        {risk && (
          <span className={'tc-level ' + risk.severity}>
            {levels[risk.severity]} критичность · {riskStatuses[risk.status]}
          </span>
        )}
      </div>
      {!p?.role ? (
        <small>Прогноз доступен участникам проекта.</small>
      ) : preview.error || !preview.data ? (
        <Load state={preview} />
      ) : risk ? (
        <div className="tc-row">
          <strong>{risk.title}</strong>
          <Link className="tc-action" to={'/risks?task=' + task.id + '&risk=' + risk.id}>
            Перейти к риску <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      ) : (
        <small>
          {task.aiStatus === 'ANALYZED'
            ? 'AI не выявил рисков'
            : 'Прогноза пока нет · ' + states[task.aiStatus]}
        </small>
      )}
      {p?.role && task.aiAnalyzedAt && (
        <small>Проверено {date(task.aiAnalyzedAt, p.timezone)}</small>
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
    <div className="tc-stack">
      <BackLink to="/tasks" label="К задачам" />
      <Load state={detail} />
      <section className="panel tc-card">
        <div className="tc-row">
          <small>
            <TaskCode code={t.code} /> · {dept?.name}
          </small>
          <TaskStatus status={t.status} />
        </div>
        <h2>{t.title}</h2>
        {t.description && <p>{t.description}</p>}
        {t.blockedReason && <p className="tc-warning">{t.blockedReason}</p>}
        {t.reviewComment && <p>Замечание при приёмке · {t.reviewComment}</p>}
        <div className="tc-grid">
          <div>
            <small>План</small>
            {t.plannedStart && date(t.plannedStart) + ' — '}
            {date(t.plannedEnd)}
          </div>
          <div>
            <small>Исполнитель</small>
            {owner?.name ?? 'Не назначен'}
          </div>
          {t.expectedCompletionDate && (
            <div>
              <small>Ожидаемая готовность</small>
              {date(t.expectedCompletionDate)}
            </div>
          )}
          {dept?.kind === 'CONSTRUCTION' && (
            <div>
              <small>Выполнено · {t.progress}%</small>
              {t.completedVolume} из {t.plannedVolume} {t.unit} {t.location}
            </div>
          )}
        </div>
        {can('assign') && (
          <form
            className="tc-row tc-assign"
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
            <label>
              Назначить исполнителя
              <select
                name="member"
                defaultValue={t.assigneeMemberId ?? ''}
                required={p?.role === 'BRIGADIER' && !p.admin}
              >
                <option value="">Не назначен</option>
                {tree.members
                  .filter((m) => data.assignees.includes(m.id))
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
            className="tc-grid"
            key={t.version}
            onSubmit={(e) => {
              e.preventDefault()
              void action.save(
                url + '/status',
                'PATCH',
                { ...Object.fromEntries(new FormData(e.currentTarget)), version: t.version },
                reload,
              )
            }}
          >
            <label>
              Статус
              <select name="status" defaultValue={t.status}>
                {(['OPEN', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'COMPLETED'] as const).map(
                  (s) => (
                    <option key={s} value={s}>
                      {statuses[s]}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              Причина блокировки
              <input name="blockedReason" maxLength={1000} defaultValue={t.blockedReason ?? ''} />
            </label>
            <label>
              Готовность
              <input
                type="date"
                name="expectedCompletionDate"
                defaultValue={t.expectedCompletionDate ?? ''}
              />
            </label>
            <Button type="submit" disabled={action.pending}>
              Сохранить статус
            </Button>
          </form>
        )}
        <div className="tc-row">
          {can('edit') && (
            <>
              <Button secondary onClick={() => edit(true)}>
                Изменить задачу
              </Button>
              <Button
                secondary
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
                Удалить
              </Button>
            </>
          )}
          {can('submit') && (
            <Button
              disabled={action.pending}
              onClick={() => void action.save(url + '/submit', 'POST', {}, reload)}
            >
              Передать на приёмку
            </Button>
          )}
          {can('review') && (
            <>
              <Button
                disabled={action.pending}
                onClick={() => {
                  if (confirm('Принять работу «' + t.title + '»? Объём будет зафиксирован.'))
                    void action.save(url + '/accept', 'POST', {}, reload)
                }}
              >
                Принять работу
              </Button>
              <Button
                secondary
                disabled={action.pending}
                onClick={() => {
                  const comment = prompt('Что нужно исправить?')
                  if (comment?.trim())
                    void action.save(url + '/return', 'POST', { comment }, reload)
                }}
              >
                На доработку
              </Button>
            </>
          )}
        </div>
        {action.error && (
          <p role="alert" className="tc-error">
            {action.error}{' '}
            <Button secondary onClick={reload}>
              Обновить
            </Button>
          </p>
        )}
        {editing && (
          <TaskEditor
            task={t}
            tree={tree}
            allowed={tree.departments
              .filter((d) => tree.manageDepartments || d.id === t.departmentId)
              .map((d) => d.id)}
            close={() => edit(false)}
            done={() => {
              edit(false)
              reload()
            }}
          />
        )}
      </section>
      {(data.related.length > 0 || can('edit')) && (
        <section className="panel tc-card">
          <h2>Связанные задачи</h2>
          <ExpandableList
            pageSize={tree.pageSize}
            items={data.related.map((r) => (
              <div key={r.id} className="tc-row">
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
        <details className="panel tc-card" onToggle={(e) => show(e.currentTarget.open)}>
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
