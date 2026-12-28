import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOverview, type OverviewView, type RiskLevel, type WorkView } from '../../api/construction'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Loader } from '../../components/ui/Loader'
import { useAppLayout } from '../../layouts/useAppLayout'

const riskLabels: Record<RiskLevel, string> = {
  LOW: 'Низкий',
  MEDIUM: 'Средний',
  HIGH: 'Высокий',
  CRITICAL: 'Критический',
  INSUFFICIENT_DATA: 'Недостаточно данных',
}
const taskStatusLabels: Record<string, string> = {
  OPEN: 'Открыта',
  IN_PROGRESS: 'В работе',
  BLOCKED: 'Заблокирована',
  IN_REVIEW: 'На проверке',
  COMPLETED: 'Готова',
}
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

function dateLabel(value: string | null | undefined) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(value + 'T12:00:00'))
}
function RiskTag({ level }: { level: RiskLevel }) {
  return <span className={`status-tag risk-${level.toLowerCase()}`}>{riskLabels[level]}</span>
}
function WorkRiskRow({ work }: { work: WorkView }) {
  return (
    <Link className="risk-work-row" to={`/works/${work.id}`}>
      <span className="risk-work-main">
        <span className="work-code">{work.code}</span>
        <strong>{work.title}</strong>
        <small>{work.location || 'Участок не указан'}</small>
      </span>
      <span className="risk-work-meta">
        <RiskTag level={work.riskLevel} />
        {work.delayWorkingDays > 0 && <strong className="delay-value">+{work.delayWorkingDays} дн.</strong>}
        <Icon name="chevron" size={17} />
      </span>
    </Link>
  )
}

export function HomePage() {
  const { selectedProjectId, projectLoading, projectError, reloadProjects } = useAppLayout()
  const [overview, setOverview] = useState<OverviewView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOverview = useCallback(async () => {
    if (!selectedProjectId) {
      setOverview(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setOverview(await getOverview(selectedProjectId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить обзор проекта.')
    } finally {
      setLoading(false)
    }
  }, [selectedProjectId])

  useEffect(() => {
    void Promise.resolve().then(() => loadOverview())
  }, [loadOverview])

  if (projectLoading || loading) {
    return (
      <div className="panel page-loading">
        <Loader />
        <span>Загружаем состояние проекта…</span>
      </div>
    )
  }

  if (!selectedProjectId) {
    return (
      <section className="panel empty-section">
        <Icon name="works" size={32} />
        <h2>Пока нет доступного проекта</h2>
        <p>{projectError || 'Добавьте участие в проекте, чтобы увидеть работы, сроки и риски.'}</p>
        <Button secondary onClick={() => void reloadProjects()}>
          Обновить <Icon name="refresh" size={16} />
        </Button>
      </section>
    )
  }

  if (error || !overview) {
    return (
      <section className="panel empty-section">
        <Icon name="info" size={32} />
        <h2>Не удалось загрузить обзор</h2>
        <p>{error || 'Данные проекта пока недоступны.'}</p>
        <Button secondary onClick={() => void loadOverview()}>
          Повторить <Icon name="refresh" size={16} />
        </Button>
      </section>
    )
  }

  const maxProgress = Math.max(1, ...overview.progress.map((point) => point.completedVolume))
  const metrics = [
    { label: 'Всего работ', value: overview.totalWorks, icon: 'works', tone: 'neutral' },
    { label: 'Выполняются', value: overview.activeWorks, icon: 'clock', tone: 'blue' },
    { label: 'Под риском', value: overview.worksAtRisk, icon: 'risk', tone: 'amber' },
    { label: 'Задачи заблокированы', value: overview.blockedDepartmentTasks, icon: 'lock', tone: 'red' },
  ] as const

  return (
    <div className="construction-dashboard">
      <section className="project-summary panel">
        <div>
          <span className="eyebrow">ТЕКУЩИЙ ПРОЕКТ</span>
          <h2>{overview.project.name}</h2>
          <p>{overview.project.location || 'Местоположение не указано'}</p>
        </div>
        <div className="project-dates">
          <div>
            <span>Плановое завершение</span>
            <strong>{dateLabel(overview.project.planEndDate)}</strong>
          </div>
          <div>
            <span>Прогноз завершения</span>
            <strong>{dateLabel(overview.forecastEndDate)}</strong>
          </div>
          {overview.projectedDelayWorkingDays > 0 && (
            <span className="status-tag risk-high">+{overview.projectedDelayWorkingDays} рабочих дн.</span>
          )}
        </div>
      </section>

      <section className="dashboard-metrics" aria-label="Показатели проекта">
        {metrics.map((metric) => (
          <article className="panel metric-card" key={metric.label}>
            <span className={`metric-icon metric-${metric.tone}`}>
              <Icon name={metric.icon} size={19} />
            </span>
            <span className="metric-label">{metric.label}</span>
            <strong>{numberFormat.format(metric.value)}</strong>
          </article>
        ))}
      </section>

      <div className="dashboard-columns">
        <section className="panel dashboard-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">КОНТРОЛЬ СРОКОВ</span>
              <h2>Работы под риском</h2>
            </div>
            <Link className="text-button" to="/risks">Все риски <Icon name="arrow" size={15} /></Link>
          </div>
          {overview.criticalWorks.length > 0 ? (
            <div className="risk-work-list">
              {overview.criticalWorks.map((work) => <WorkRiskRow key={work.id} work={work} />)}
            </div>
          ) : (
            <div className="inline-empty"><Icon name="check" size={20} /><span>По текущим данным работ с отклонением нет.</span></div>
          )}
        </section>

        <section className="panel dashboard-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ОБЕСПЕЧЕНИЕ</span>
              <h2>Задачи отделов</h2>
            </div>
            <Link className="text-button" to="/departments">Все задачи <Icon name="arrow" size={15} /></Link>
          </div>
          {overview.urgentTasks.length > 0 ? (
            <div className="urgent-task-list">
              {overview.urgentTasks.map((task) => (
                <div className="urgent-task-row" key={task.id}>
                  <span className={`task-status-dot task-${task.status.toLowerCase()}`} />
                  <div>
                    <strong>{task.title}</strong>
                    <small>{task.departmentName} · срок {dateLabel(task.dueDate)}</small>
                  </div>
                  <span className="task-status-label">{taskStatusLabels[task.status] || task.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="inline-empty"><Icon name="check" size={20} /><span>Нет задач, требующих внимания.</span></div>
          )}
        </section>
      </div>

      <section className="panel dashboard-section progress-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ФАКТИЧЕСКОЕ ВЫПОЛНЕНИЕ</span>
            <h2>Динамика отчётов</h2>
          </div>
          <Link className="text-button" to="/reports">Открыть отчёты <Icon name="arrow" size={15} /></Link>
        </div>
        {overview.progress.length > 0 ? (
          <div className="weekly-chart">
            {overview.progress.slice(-8).map((point) => (
              <div className="weekly-chart-column" key={point.week}>
                <span className="weekly-chart-value">{numberFormat.format(point.completedVolume)}</span>
                <div className="weekly-chart-track">
                  <span style={{ height: `${Math.max(5, (point.completedVolume / maxProgress) * 100)}%` }} />
                </div>
                <small>{point.week}</small>
              </div>
            ))}
          </div>
        ) : (
          <div className="inline-empty"><Icon name="chart" size={20} /><span>Динамика появится после первых сменных отчётов.</span></div>
        )}
      </section>
    </div>
  )
}
