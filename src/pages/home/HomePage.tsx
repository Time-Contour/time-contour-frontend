import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppLayout } from '../../layouts/useAppLayout'
import { projectsPath, useMutation, useResource, useProjectPath } from '../../hooks/useWorkspace'
import { date, statuses, type Person, type Feed, type RiskFeed } from '../../api/workspace'
import { CandidatePicker } from '../projects/CandidatePicker'
import { Button } from '../../components/ui/Button'
import { Workspace, Load, Dialog, Submit } from '../../components/projects/Workspace'
import { roleLabels } from '../../api/construction'

function NewProject({ close }: { close: () => void }) {
  const [person, pick] = useState<Person | null>(null)
  const { reloadProjects, selectProject } = useAppLayout()
  const action = useMutation()
  return (
    <Dialog title="Создать проект" close={close} busy={action.pending}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void action.save<string>(
            projectsPath,
            'POST',
            { ...Object.fromEntries(new FormData(e.currentTarget)), managerId: person?.id },
            (id) => {
              close()
              void reloadProjects().then(() => selectProject(id))
            },
            'Проект создан',
          )
        }}
      >
        <label>
          Название
          <input name="name" required maxLength={200} />
        </label>
        <div className="tc-grid">
          <label>
            Код
            <input name="code" required maxLength={40} />
          </label>
          <label>
            Часовой пояс
            <input name="timezone" defaultValue="Europe/Moscow" required list="zones" />
            <datalist id="zones">
              {Intl.supportedValuesOf('timeZone').map((t) => (
                <option key={t}>{t}</option>
              ))}
            </datalist>
          </label>
          <label>
            Начало
            <input type="date" name="planStartDate" required />
          </label>
          <label>
            Окончание
            <input type="date" name="planEndDate" required />
          </label>
        </div>
        <label>
          Адрес
          <input name="location" maxLength={255} />
        </label>
        <label>
          Описание
          <textarea name="description" maxLength={1000} />
        </label>
        <details open={!!person}>
          <summary>Руководитель проекта</summary>
          <CandidatePicker selected={person} pick={pick} />
        </details>
        <Submit state={action} label="Создать проект" />
      </form>
    </Dialog>
  )
}
function Overview() {
  const { selectedProject: p } = useAppLayout()
  const path = useProjectPath()
  const feed = useResource<Feed>(path + '/tasks')
  const risks = useResource<RiskFeed>(p?.role ? path + '/risks' : null)
  if (!p) return null
  return (
    <section className="panel tc-card">
      <div className="tc-row">
        <h2>{p.name}</h2>
        <span className="muted">{p.code}</span>
      </div>
      <p>
        {p.location} {p.description}
      </p>
      <small>
        {date(p.planStartDate)} — {date(p.planEndDate)} · {p.timezone}
      </small>
      <div className="tc-grid">
        <Link to="/tasks">
          {p.role === 'WORKER' ? 'Мои задачи' : 'Задачи'} · {feed.data?.total ?? '…'} →
        </Link>
        {p.role && <Link to="/risks">AI-риски · {risks.data?.total ?? '…'} →</Link>}
        <Link to="/organization">Структура проекта →</Link>
      </div>
      <Load state={feed} />
      <Load state={risks} />
      {feed.data && feed.data.items.length > 0 && (
        <div>
          <h2>{p.role === 'WORKER' ? 'Мои задачи' : 'Ближайшие задачи'}</h2>
          {feed.data.items.slice(0, 5).map((t) => (
            <Link className="tc-task" key={t.id} to={'/tasks/' + t.id}>
              <strong>
                {t.code} · {t.title}
              </strong>
              <span>{statuses[t.status]}</span>
              <span>{date(t.plannedEnd)}</span>
            </Link>
          ))}
        </div>
      )}
      {risks.data?.items.slice(0, 3).map((r) => (
        <Link className="tc-warning" to="/risks" key={r.id}>
          {r.title}
        </Link>
      ))}
    </section>
  )
}
export function HomePage() {
  const { user, projects, selectProject, selectedProject } = useAppLayout()
  const [open, set] = useState(false)
  const [q, search] = useState('')
  return (
    <div className="tc tc-stack">
      {user?.roleNames?.includes('ADMIN') && (
        <div>
          <Button onClick={() => set(true)}>Создать проект</Button>
        </div>
      )}
      {open && <NewProject close={() => set(false)} />}
      <Workspace>
        <Overview />
      </Workspace>
      {projects.length > 1 && (
        <section className="panel tc-card">
          <h2>Проекты</h2>
          <input
            aria-label="Найти проект"
            placeholder="Название или код"
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {projects
            .filter((p) => (p.name + ' ' + p.code).toLowerCase().includes(q.toLowerCase()))
            .map((p) => (
              <button
                key={p.id}
                className="tc-choice"
                aria-pressed={p.id === selectedProject?.id}
                onClick={() => selectProject(p.id)}
              >
                {p.name}
                <small>
                  {p.role ? roleLabels[p.role] : 'Администратор'} · до {date(p.planEndDate)}
                </small>
              </button>
            ))}
        </section>
      )}
    </div>
  )
}
