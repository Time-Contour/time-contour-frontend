import { Link } from 'react-router-dom'
import { ArrowRight, CircleAlert, Clock3, ShieldAlert } from 'lucide-react'
import { type TaskStatusTotals, type RiskOverview, date, states } from '../../api/workspace'

type Segment = { label: string; value: number; tone: string }

function RatioChart({
  segments,
  total,
  label,
}: {
  segments: Segment[]
  total: number
  label: string
}) {
  return (
    <div className="dashboard-ratio">
      <div
        className="dashboard-ratio-track"
        role="img"
        aria-label={
          label + ': ' + segments.map((segment) => segment.label + ' ' + segment.value).join(', ')
        }
      >
        {segments
          .filter((segment) => segment.value > 0)
          .map((segment) => (
            <span key={segment.tone} data-tone={segment.tone} style={{ flexGrow: segment.value }} />
          ))}
      </div>
      <ul className="dashboard-legend">
        {segments.map((segment) => (
          <li key={segment.tone}>
            <span data-tone={segment.tone} aria-hidden="true" />
            <span>{segment.label}</span>
            <b>{segment.value}</b>
            <small>{total ? Math.round((segment.value / total) * 100) : 0}%</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ProjectDashboard({
  taskTotals,
  risks,
  showRisks,
  timezone,
}: {
  taskTotals: TaskStatusTotals
  risks?: RiskOverview
  showRisks: boolean
  timezone: string
}) {
  const values = taskTotals.statuses
  const completed = (values.COMPLETED ?? 0) + (values.ACCEPTED ?? 0)
  const inWork = (values.IN_PROGRESS ?? 0) + (values.IN_REVIEW ?? 0) + (values.ON_REVIEW ?? 0)
  const blocked = values.BLOCKED ?? 0
  const waiting = (values.PLANNED ?? 0) + (values.READY ?? 0) + (values.OPEN ?? 0)
  const segments = [
    { label: 'Завершены', value: completed, tone: 'complete' },
    { label: 'В работе и на проверке', value: inWork, tone: 'progress' },
    { label: 'Открыты и запланированы', value: waiting, tone: 'waiting' },
    { label: 'Заблокированы', value: blocked, tone: 'blocked' },
  ]
  const completion = taskTotals.total ? Math.round((completed / taskTotals.total) * 100) : 0
  const analysis = risks?.analysis
  const aiSegments = analysis
    ? [
        { label: states.ANALYZED, value: analysis.states.ANALYZED ?? 0, tone: 'complete' },
        { label: states.PROCESSING, value: analysis.states.PROCESSING ?? 0, tone: 'progress' },
        { label: states.PENDING, value: analysis.states.PENDING ?? 0, tone: 'waiting' },
        { label: states.RETRY, value: analysis.states.RETRY ?? 0, tone: 'retry' },
        { label: states.FAILED, value: analysis.states.FAILED ?? 0, tone: 'blocked' },
      ]
    : []
  const analyzedTotal = aiSegments.reduce((sum, segment) => sum + segment.value, 0)
  return (
    <div className="dashboard-grid">
      <section className="panel dashboard-card dashboard-tasks">
        <header className="dashboard-card-heading">
          <h2>Состояние задач</h2>
          <Link className="tc-action" to="/tasks">
            К задачам <ArrowRight size={16} aria-hidden />
          </Link>
        </header>
        <div className="dashboard-task-chart">
          <div className="dashboard-completion" aria-label={completion + '% задач завершено'}>
            <div
              className="dashboard-donut"
              style={{ '--completion': completion + '%' } as React.CSSProperties}
            >
              <div>
                <strong>{completion}%</strong>
                <small>завершено</small>
              </div>
            </div>
            <p>
              <b>{completed}</b> из {taskTotals.total} задач
            </p>
          </div>
          <RatioChart segments={segments} total={taskTotals.total} label="Распределение задач" />
        </div>
      </section>
      {showRisks && risks && analysis && (
        <section className="panel dashboard-card">
          <header className="dashboard-card-heading">
            <h2>AI-риски</h2>
            <Link className="tc-action" to="/risks">
              К рискам <ArrowRight size={16} aria-hidden />
            </Link>
          </header>
          <div className="dashboard-risk-metrics">
            <div>
              <ShieldAlert size={18} aria-hidden />
              <strong>{risks.total}</strong>
              <span>Актуальные риски</span>
            </div>
            <div>
              <Clock3 size={18} aria-hidden />
              <strong>{analysis.overdue}</strong>
              <span>Просрочено</span>
            </div>
            <div>
              <CircleAlert size={18} aria-hidden />
              <strong>{analysis.blocked}</strong>
              <span>Заблокировано</span>
            </div>
          </div>
          <h3>Проверка задач</h3>
          <RatioChart
            segments={aiSegments}
            total={analyzedTotal}
            label="Состояние AI-анализа проекта"
          />
          <small className="muted">
            {analysis.analyzedAt
              ? 'Последняя проверка ' + date(analysis.analyzedAt, timezone)
              : 'Проверок пока не было'}
          </small>
        </section>
      )}
    </div>
  )
}
