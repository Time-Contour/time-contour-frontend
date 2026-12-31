import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { type TaskStatusTotals, type RiskOverview, date, levels, states } from '../../api/workspace'

const severityOrder = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const
const taskPlural = new Intl.PluralRules('ru')
const taskNames = { one: 'задача', few: 'задачи', many: 'задач', other: 'задачи' }
function taskCount(count: number) {
  const form = taskPlural.select(count)
  return (
    count +
    ' ' +
    (form === 'one' || form === 'few' || form === 'many' ? taskNames[form] : taskNames.other)
  )
}

function TaskDistribution({ taskTotals }: { taskTotals: TaskStatusTotals }) {
  const { statuses: values, total } = taskTotals
  const completed = (values.COMPLETED ?? 0) + (values.ACCEPTED ?? 0)
  const groups = [
    { label: 'Завершены', value: completed, tone: 'complete' },
    { label: 'В работе', value: values.IN_PROGRESS ?? 0, tone: 'progress' },
    {
      label: 'На проверке',
      value: (values.IN_REVIEW ?? 0) + (values.ON_REVIEW ?? 0),
      tone: 'review',
    },
    {
      label: 'К выполнению',
      value: (values.PLANNED ?? 0) + (values.READY ?? 0) + (values.OPEN ?? 0),
      tone: 'waiting',
    },
    { label: 'Заблокированы', value: values.BLOCKED ?? 0, tone: 'blocked' },
  ]
  const [picked, pick] = useState<string>()
  const [hovered, hover] = useState<string>()
  const active = groups.find((group) => group.tone === (hovered ?? picked))
  const percent = (value: number) => (total ? (value / total) * 100 : 0)
  const count = active ? active.value : total
  const gap = groups.filter((group) => group.value).length > 1 ? 0.65 : 0

  return (
    <section className="panel dashboard-card">
      <header>
        <h2>Состояние задач</h2>
        <Link to="/tasks" aria-label="К задачам">
          <ArrowUpRight aria-hidden size={21} />
        </Link>
      </header>
      {total === 0 ? (
        <p className="chart-empty">Пока нет доступных задач</p>
      ) : (
        <>
          <div className="task-distribution">
            <div className="task-donut" onPointerLeave={() => hover(undefined)}>
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle className="donut-track" cx="100" cy="100" r="85" />
                {groups.map((group, index) => {
                  if (!group.value) return null
                  const share = percent(group.value)
                  const start = percent(
                    groups.slice(0, index).reduce((sum, item) => sum + item.value, 0),
                  )
                  const spacing = Math.min(gap, share / 4)
                  return (
                    <circle
                      key={group.tone}
                      className="donut-segment"
                      data-tone={group.tone}
                      cx="100"
                      cy="100"
                      r="85"
                      pathLength="100"
                      transform={'rotate(' + (start * 3.6 - 90 + spacing * 1.8) + ' 100 100)'}
                      strokeDasharray={share - spacing + ' 100'}
                      data-dim={!!active && active !== group}
                      onPointerEnter={(event) => {
                        if (event.pointerType === 'mouse') hover(group.tone)
                      }}
                      onClick={() => pick(picked === group.tone ? undefined : group.tone)}
                    />
                  )
                })}
              </svg>
              <div className="donut-label">
                <strong>{active ? Math.round(percent(count)) + '%' : total}</strong>
                <span>{active ? taskCount(count) : 'Всего задач'}</span>
              </div>
            </div>
            <div className="task-legend" onPointerLeave={() => hover(undefined)}>
              {groups.map((group) => (
                <button
                  type="button"
                  key={group.tone}
                  data-tone={group.tone}
                  aria-pressed={picked === group.tone}
                  data-active={active === group}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') hover(group.tone)
                  }}
                  onClick={() => pick(picked === group.tone ? undefined : group.tone)}
                >
                  <i aria-hidden />
                  <span>{group.label}</span>
                  <b>{group.value}</b>
                  <small>{Math.round(percent(group.value))}%</small>
                </button>
              ))}
            </div>
          </div>
          <footer>
            <span>
              Выполнено{' '}
              <b>
                {completed} из {total}
              </b>
            </span>
            <b>{Math.round(percent(completed))}%</b>
          </footer>
        </>
      )}
    </section>
  )
}

function RiskDistribution({ risks, timezone }: { risks: RiskOverview; timezone: string }) {
  const { total, analysis, severities } = risks
  const analyzed = analysis.states.ANALYZED ?? 0
  const checkedTotal = Object.values(analysis.states).reduce((sum, n) => sum + n, 0)
  return (
    <section className="panel dashboard-card">
      <header>
        <h2>AI-риски</h2>
        <Link to="/risks" aria-label="К рискам">
          <ArrowUpRight aria-hidden size={21} />
        </Link>
      </header>
      <div className="risk-distribution">
        <div className="risk-count">
          <strong>{total}</strong>
          <span>Актуальные риски</span>
        </div>
        {total && severities ? (
          <div className="risk-bars">
            {severityOrder.map((key) => {
              const count = severities[key] ?? 0
              return (
                <Link
                  key={key}
                  to={'/risks?severity=' + key}
                  data-tone={key}
                  aria-label={levels[key] + ' критичность, рисков ' + count}
                >
                  <span>{levels[key]}</span>
                  <span className="risk-track">
                    <i style={{ width: (count / total) * 100 + '%' }} />
                  </span>
                  <b>{count}</b>
                </Link>
              )
            })}
          </div>
        ) : (
          <p>{total ? 'Распределение недоступно' : 'Актуальных рисков нет'}</p>
        )}
      </div>
      <footer>
        <span>
          Просрочено <b>{analysis.overdue}</b>
        </span>
        <span>
          Заблокировано <b>{analysis.blocked}</b>
        </span>
      </footer>
      <details className="analysis-breakdown">
        <summary>
          Проверено задач · {analyzed} из {checkedTotal}
        </summary>
        <div>
          {Object.entries(states).map(([key, label]) => (
            <span key={key}>
              {label} <b>{analysis.states[key as keyof typeof states] ?? 0}</b>
            </span>
          ))}
          <small>
            {analysis.analyzedAt
              ? 'Последняя проверка ' + date(analysis.analyzedAt, timezone)
              : 'Проверок пока не было'}
          </small>
        </div>
      </details>
    </section>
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
  return (
    <div className="dashboard-grid">
      <TaskDistribution taskTotals={taskTotals} />
      {showRisks && risks && <RiskDistribution risks={risks} timezone={timezone} />}
    </div>
  )
}
