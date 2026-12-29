import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppLayout } from '../../layouts/useAppLayout'
import { query, statuses, date, type Feed, type Tree } from '../../api/workspace'
import { useProjectPath, useResource, useDebounce } from '../../hooks/useWorkspace'
import { Workspace, Load, Pager } from '../../components/projects/Workspace'
import { Button } from '../../components/ui/Button'
import { TaskEditor } from './TaskEditor'

function List() {
  const path = useProjectPath()
  const { selectedProject: p } = useAppLayout()
  const navigate = useNavigate()
  const [q, set] = useState('')
  const [status, filter] = useState('')
  const [departmentId, unit] = useState('')
  const [mine, only] = useState(p?.role === 'WORKER')
  const [page, move] = useState(0)
  const [open, edit] = useState(false)
  const stable = useDebounce(q)
  const feed = useResource<Feed>(
    path + '/tasks' + query({ q: stable, status, departmentId, mine, page }),
  )
  const structure = useResource<Tree>(path + '/organization')
  const tree = structure.data
  const items = feed.data
  const names = new Map(tree?.members.map((m) => [m.id, m.name]))
  return (
    <div className="tc-stack">
      <div className="tc-row">
        <input
          type="search"
          value={q}
          placeholder="Код или название"
          aria-label="Поиск задач"
          onChange={(e) => {
            set(e.target.value)
            move(0)
          }}
        />
        {p?.role === 'WORKER' ? (
          <strong>Мои задачи</strong>
        ) : (
          <Button
            secondary
            aria-pressed={mine}
            onClick={() => {
              only(!mine)
              move(0)
            }}
          >
            {mine ? 'Показать все' : 'Мои задачи'}
          </Button>
        )}
        {!!items?.creatable.length && tree && (
          <Button onClick={() => edit(true)}>Новая задача</Button>
        )}
      </div>
      <div className="tc-grid">
        <select
          aria-label="Статус"
          value={status}
          onChange={(e) => {
            filter(e.target.value)
            move(0)
          }}
        >
          <option value="">Все статусы</option>
          {Object.entries(statuses).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select
          aria-label="Отдел"
          value={departmentId}
          onChange={(e) => {
            unit(e.target.value)
            move(0)
          }}
        >
          <option value="">Все отделы</option>
          {tree?.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      <Load state={feed} />
      <Load state={structure} />
      {items && (
        <section className="panel tc-card">
          {!items.items.length ? (
            <p>Нет задач по выбранным условиям.</p>
          ) : (
            <small>Задач · {items.total}</small>
          )}
          {items.items.map((t) => (
            <Link className="tc-task" key={t.id} to={'/tasks/' + t.id}>
              <div>
                <small>
                  {t.code} · {tree?.departments.find((d) => d.id === t.departmentId)?.name}
                </small>
                <strong>{t.title}</strong>
                {t.description && <p>{t.description}</p>}
              </div>
              <div>
                <span className={t.status === 'BLOCKED' ? 'tc-warning' : ''}>
                  {statuses[t.status]}
                </span>
                <small>{names.get(t.assigneeMemberId ?? '') ?? 'Не назначен'}</small>
              </div>
              <div>
                До {date(t.plannedEnd)}
                {t.plannedVolume !== null && (
                  <>
                    <small>
                      {t.completedVolume} из {t.plannedVolume} {t.unit}
                    </small>
                    <progress max="100" value={t.progress} aria-label="Выполнение" />
                  </>
                )}
              </div>
            </Link>
          ))}
          <Pager page={page} move={move} more={items.total > 20 * (page + 1)} />
        </section>
      )}
      {open && tree && items && (
        <TaskEditor
          allowed={items.creatable}
          tree={tree}
          close={() => edit(false)}
          done={(id) => navigate('/tasks/' + id)}
        />
      )}
    </div>
  )
}
export function TasksPage() {
  return (
    <Workspace>
      <List />
    </Workspace>
  )
}
