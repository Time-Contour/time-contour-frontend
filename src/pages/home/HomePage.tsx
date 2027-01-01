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
import { HomeAssistant } from './HomeAssistant'
import { ProjectDashboard } from './ProjectDashboard'
import { CalendarDays, FileText, MapPin, Network } from 'lucide-react'
import {
  date,
  query,
  type Person,
  type TaskStatusTotals,
  type RiskOverview,
  type PageResult,
} from '../../api/workspace'
import { CandidatePicker } from '../projects/CandidatePicker'
import { Button } from '../../components/ui/Button'
import { Workspace, Load, LoadMore, Dialog, Submit } from '../../components/projects/Workspace'
import { roleLabels, type ProjectView } from '../../api/construction'
import { usePresence } from '../../hooks/usePresence'

function NewProject({ close, closing }: { close: () => void; closing?: boolean }) {
  const [person, pick] = useState<Person | null>(null)
  const { reloadProjects, selectProject } = useAppLayout()
  const action = useMutation()
  return (
    <Dialog title="Создать проект" close={close} busy={action.pending} closing={closing}>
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
function ProjectIdentity({ project: p }: { project: ProjectView }) {
  return (
    <section className="panel tc-card project-identity">
      <div className="project-identity-head">
        <div className="project-identity-title">
          <h2>{p.name}</h2>
          <span className="project-code">{p.code}</span>
        </div>
        {p.location && (
          <p className="project-location">
            <MapPin size={15} aria-hidden /> {p.location}
          </p>
        )}
      </div>
      {p.description && (
        <details className="tc-project-description">
          <summary>Описание проекта</summary>
          <p>{p.description}</p>
        </details>
      )}
      <div className="project-identity-meta">
        <span>
          <CalendarDays size={15} aria-hidden /> {date(p.planStartDate)} — {date(p.planEndDate)}
        </span>
        <span className="project-timezone">{p.timezone}</span>
      </div>
      <nav className="tc-shortcuts" aria-label="Разделы проекта">
        {p.role && (
          <Link className="tc-action" to="/reports">
            <FileText size={16} aria-hidden /> Отчёты
          </Link>
        )}
        <Link className="tc-action" to="/organization">
          <Network size={16} aria-hidden />
          Структура проекта
        </Link>
      </nav>
    </section>
  )
}

function Overview() {
  const { selectedProject: p } = useAppLayout()
  const path = useProjectPath()
  const feed = useResource<TaskStatusTotals>(path + '/tasks/summary')
  const risks = useResource<RiskOverview>(p?.role ? path + '/risks/summary' : null)
  if (!p) return null
  return (
    <div className="tc-stack project-overview">
      <Load state={feed} />
      <Load state={risks} />
      {feed.data && (
        <ProjectDashboard
          taskTotals={feed.data}
          risks={risks.data}
          showRisks={!!p.role}
          timezone={p.timezone}
        />
      )}
    </div>
  )
}
export function HomePage() {
  const { user, projectTotal, selectProject, selectedProject } = useAppLayout()
  const [open, set] = useState(false)
  const newProjectPresence = usePresence(open)
  const [q, search] = useState('')
  const stable = useDebounce(q)
  const projects = usePagedResource<PageResult<ProjectView>>(
    projectTotal > 1 ? projectsPath + query({ q: stable }) : null,
  )
  return (
    <div className="tc tc-stack home-page">
      {user?.roleNames?.includes('ADMIN') && (
        <div className="home-toolbar">
          <Button onClick={() => set(true)}>Создать проект</Button>
        </div>
      )}
      {newProjectPresence.mounted && (
        <NewProject close={() => set(false)} closing={newProjectPresence.closing} />
      )}
      <div className="tc-stack overview-tools">
        <HomeAssistant />
        {selectedProject && <ProjectIdentity project={selectedProject} />}
      </div>
      <Workspace>
        <Overview />
      </Workspace>
      {projectTotal > 1 && (
        <section className="panel tc-card project-list-panel">
          <h2>Проекты</h2>
          <input
            className="project-search-input"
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
