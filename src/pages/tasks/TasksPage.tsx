import { Plus, Search } from 'lucide-react'
import { usePagedResource } from '../../hooks/usePagedResource'
import { useState } from 'react'
import { TaskList } from '../../components/projects/TaskList'
import { useNavigate } from 'react-router-dom'
import { useAppLayout } from '../../layouts/useAppLayout'
import { query, statuses, type Feed, type Tree } from '../../api/workspace'
import { useProjectPath, useResource, useDebounce } from '../../hooks/useWorkspace'
import { Workspace, Load, LoadMore } from '../../components/projects/Workspace'
import { Button } from '../../components/ui/Button'
import { TaskEditor } from './TaskEditor'
import { usePresence } from '../../hooks/usePresence'

function List() {
  const path = useProjectPath()
  const { selectedProject: p } = useAppLayout()
  const navigate = useNavigate()
  const [q, set] = useState('')
  const [status, filter] = useState('')
  const [departmentId, unit] = useState('')
  const [mine, only] = useState(p?.role === 'WORKER')
  const [open, edit] = useState(false)
  const editorPresence = usePresence(open)
  const stable = useDebounce(q)
  const feed = usePagedResource<Feed>(
    path + '/tasks' + query({ q: stable, status, departmentId, mine }),
  )
  const structure = useResource<Tree>(path + '/organization')
  const tree = structure.data
  const items = feed.data
  return (
    <div className="tc-stack tasks-page">
      <section className="panel tasks-panel">
        <div className="tasks-toolbar">
          <label className="search-field tasks-search">
            <Search size={17} aria-hidden />
            <input
              type="search"
              value={q}
              placeholder="Код или название"
              aria-label="Поиск задач"
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="tasks-toolbar-filters">
            <select aria-label="Статус" value={status} onChange={(e) => filter(e.target.value)}>
              <option value="">Все статусы</option>
              {Object.entries(statuses).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <select aria-label="Отдел" value={departmentId} onChange={(e) => unit(e.target.value)}>
              <option value="">Все отделы</option>
              {tree?.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="tasks-toolbar-actions">
            {p?.role === 'WORKER' ? (
              <strong className="tasks-scope">Мои задачи</strong>
            ) : (
              <Button secondary aria-pressed={mine} onClick={() => only(!mine)}>
                {mine ? 'Показать все' : 'Мои задачи'}
              </Button>
            )}
            {!!items?.creatable.length && tree && (
              <Button onClick={() => edit(true)}>
                <Plus size={16} aria-hidden /> Новая задача
              </Button>
            )}
          </div>
        </div>
        <Load state={feed} />
        <Load state={structure} />
        {items &&
          (items.items.length ? (
            <div className="tasks-results">
              <div className="tasks-results-head">
                <strong>Задачи</strong>
                <span className="table-count">{items.total}</span>
              </div>
              {p && <TaskList items={items.items} tree={tree} timezone={p.timezone} />}
              <LoadMore {...feed} />
            </div>
          ) : (
            <div className="empty-inline tasks-empty">
              <p>Нет задач по выбранным условиям.</p>
            </div>
          ))}
      </section>
      {editorPresence.mounted && tree && items && (
        <TaskEditor
          allowed={items.creatable}
          tree={tree}
          closing={editorPresence.closing}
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
