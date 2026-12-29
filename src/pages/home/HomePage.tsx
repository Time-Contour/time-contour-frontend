import { useState } from 'react'
import { usePagedResource } from '../../hooks/usePagedResource'
import { Link } from 'react-router-dom'
import { useAppLayout } from '../../layouts/useAppLayout'
import {
  projectsPath,
  useMutation,
  useResource,
  useProjectPath,
  useDebounce,
} from '../../hooks/useWorkspace'
import { TaskList } from '../../components/projects/TaskList'
import { ArrowRight, ListChecks, Network, ShieldAlert } from 'lucide-react'
import {
  date,
  query,
  type Person,
  type Feed,
  type RiskFeed,
  type PageResult,
} from '../../api/workspace'
import { CandidatePicker } from '../projects/CandidatePicker'
import { Button } from '../../components/ui/Button'
import { Workspace, Load, LoadMore, Dialog, Submit } from '../../components/projects/Workspace'
import { roleLabels, type ProjectView } from '../../api/construction'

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
            <select name="timezone" defaultValue="Europe/Moscow" required>
              <option value="UTC">UTC</option>
              {Intl.supportedValuesOf('timeZone').map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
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
      {p.location && <p>{p.location}</p>}
      {p.description && (
        <details className="tc-project-description">
          <summary>Описание проекта</summary>
          <p>{p.description}</p>
        </details>
      )}
      <small>
        {date(p.planStartDate)} — {date(p.planEndDate)} · {p.timezone}
      </small>
      <nav className="tc-shortcuts" aria-label="Разделы проекта">
        <Link className="tc-action" to="/tasks">
          <ListChecks size={17} aria-hidden />
          {p.role === 'WORKER' ? 'Мои задачи' : 'Задачи'} <span>{feed.data?.total ?? '…'}</span>
        </Link>
        {p.role && (
          <Link className="tc-action" to="/risks">
            <ShieldAlert size={17} aria-hidden />
            AI-риски <span>{risks.data?.total ?? '…'}</span>
          </Link>
        )}
        <Link className="tc-action" to="/organization">
          <Network size={17} aria-hidden />
          Структура проекта
        </Link>
      </nav>
      <Load state={feed} />
      <Load state={risks} />
      {feed.data && feed.data.items.length > 0 && (
        <div>
          <h2>{p.role === 'WORKER' ? 'Мои задачи' : 'Ближайшие задачи'}</h2>
          <TaskList compact items={feed.data.items.slice(0, 5)} />
        </div>
      )}
      {risks.data?.items.slice(0, 3).map((r) => (
        <Link className="tc-related" to={'/risks?risk=' + r.id} key={r.id}>
          <ShieldAlert className="tc-warning" size={18} aria-hidden />
          {r.title}
          <ArrowRight size={17} aria-hidden />
        </Link>
      ))}
    </section>
  )
}
export function HomePage() {
  const { user, projectTotal, selectProject, selectedProject } = useAppLayout()
  const [open, set] = useState(false)
  const [q, search] = useState('')
  const stable = useDebounce(q)
  const projects = usePagedResource<PageResult<ProjectView>>(
    projectTotal > 1 ? projectsPath + query({ q: stable }) : null,
  )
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
      {projectTotal > 1 && (
        <section className="panel tc-card">
          <h2>Проекты</h2>
          <input
            aria-label="Найти проект"
            placeholder="Название или код"
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <Load state={projects} />
          {projects.data?.items.length === 0 && <p>Проекты не найдены.</p>}
          {projects.data?.items.map((p) => (
            <button
              key={p.id}
              className="tc-choice tc-page-item"
              aria-pressed={p.id === selectedProject?.id}
              onClick={() => selectProject(p.id)}
            >
              {p.name}
              <small>
                {p.role ? roleLabels[p.role] : 'Администратор'} · до {date(p.planEndDate)}
              </small>
            </button>
          ))}
          <LoadMore {...projects} />
        </section>
      )}
    </div>
  )
}
