import { usePagedResource } from '../../hooks/usePagedResource'
import { useState } from 'react'
import { BackLink, RelatedTask, TaskCode } from '../../components/projects/TaskList'
import { useSearchParams } from 'react-router-dom'
import { useAppLayout } from '../../layouts/useAppLayout'
import { roleLabels } from '../../api/construction'
import { date, query, levels, states, riskStatuses, type RiskFeed } from '../../api/workspace'
import { useProjectPath, useMutation } from '../../hooks/useWorkspace'
import { Workspace, Load, LoadMore } from '../../components/projects/Workspace'
import { Button } from '../../components/ui/Button'
import { AnalysisStatus } from '../../components/projects/AnalysisStatus'
import { RiskBadges } from '../../components/projects/RiskBadges'
import { readableRiskText } from '../../api/workspace'
import { CircleAlert, Clock3, Lightbulb, ListChecks, RefreshCw, TriangleAlert } from 'lucide-react'

const RISK_STALE_AFTER_MS = 86400000

function mergeRisks(previous: RiskFeed, next: RiskFeed): RiskFeed {
  return {
    ...next,
    items: [...new Map([...previous.items, ...next.items].map((item) => [item.id, item])).values()],
    links: [...new Map([...previous.links, ...next.links].map((item) => [item.id, item])).values()],
  }
}

export function Risks({
  task,
  focus,
  initialSeverity = '',
}: {
  task?: string
  focus?: string
  initialSeverity?: string
}) {
  const path = useProjectPath()
  const { selectedProject: p } = useAppLayout()
  const [severity, level] = useState(initialSeverity)
  const [status, filter] = useState('')
  const [current, version] = useState(task && focus ? 'true' : '')
  const result = usePagedResource<RiskFeed>(
    p?.role
      ? path + (task ? '/tasks/' + task : '') + '/risks' + query({ status, severity, current })
      : null,
    mergeRisks,
  )
  const action = useMutation()
  const [now, setNow] = useState(Date.now)
  const data = result.data
  const selected = data?.items.find((r) => r.id === focus)
  const ordered =
    selected && data ? [selected, ...data.items.filter((r) => r !== selected)] : data?.items
  const time = data?.analysis.analyzedAt
  const links = new Map(data?.links.map((l) => [l.id, l]))
  if (!p?.role) return <p>Риски доступны участникам проекта.</p>
  return (
    <div className="tc-stack risks-page">
      <div className="tc-row risks-toolbar">
        <div className="risks-toolbar-info">
          {task && <h2>{focus ? 'Риски задачи' : 'История AI-рисков'}</h2>}
          {data && (
            <small>
              {data.provider === 'LOCAL_MOCK' ? 'LOCAL_MOCK · ' : ''}
              {time
                ? 'Последняя проверка проекта ' + date(time, p.timezone) + ' · ' + p.timezone
                : 'Проверок пока не было'}
            </small>
          )}
        </div>
        <Button
          secondary
          className="risks-refresh"
          disabled={result.loading}
          onClick={() => {
            setNow(Date.now())
            result.reload()
          }}
        >
          <RefreshCw size={15} aria-hidden /> Обновить
        </Button>
      </div>
      {!task && data && (
        <section className="panel risk-summary" aria-label="Состояние анализа проекта">
          <div className="risk-summary-line">
            <strong>По данным проекта</strong>
            <div className="risk-summary-chips">
              {data.analysis.overdue > 0 && (
                <span className="analysis-status" data-status="FAILED">
                  <Clock3 size={15} aria-hidden /> Просрочено <b>{data.analysis.overdue}</b>
                </span>
              )}
              {data.analysis.blocked > 0 && (
                <span className="analysis-status" data-status="RETRY">
                  <CircleAlert size={15} aria-hidden /> Заблокировано <b>{data.analysis.blocked}</b>
                </span>
              )}
            </div>
          </div>
          <div className="risk-summary-chips risk-summary-states">
            {Object.keys(states).map((key) => {
              const statusKey = key as keyof typeof states
              const count = data.analysis.states[statusKey]
              return count ? (
                <AnalysisStatus key={statusKey} status={statusKey} count={count} />
              ) : null
            })}
          </div>
          {time && now - Date.parse(time) > RISK_STALE_AFTER_MS && (
            <div className="risk-stale-note">
              <CircleAlert size={16} aria-hidden />
              <span>Данные могут устареть: последняя проверка была более суток назад.</span>
            </div>
          )}
        </section>
      )}
      <div className="risks-filters">
        <select aria-label="Критичность" value={severity} onChange={(e) => level(e.target.value)}>
          <option value="">Любая критичность</option>
          {Object.entries(levels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select aria-label="Статус риска" value={status} onChange={(e) => filter(e.target.value)}>
          <option value="">Все статусы</option>
          {Object.entries(riskStatuses).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {task && (
          <select aria-label="Версии" value={current} onChange={(e) => version(e.target.value)}>
            <option value="">Все версии</option>
            <option value="true">Актуальные</option>
            <option value="false">Архив</option>
          </select>
        )}
      </div>
      <Load state={result} />
      {data && !data.items.length && (
        <p className="panel tc-card risks-empty">
          {task || status || severity
            ? 'Нет подходящих записей'
            : !time
              ? 'Пока нет сохранённых результатов'
              : 'В сохранённых результатах рисков нет'}
        </p>
      )}
      {ordered?.map((r) => (
        <article
          key={r.id}
          className="panel tc-card risk-card tc-page-item"
          data-selected={r.id === focus}
          data-severity={r.severity}
        >
          <div className="tc-row risk-card-header">
            <RiskBadges severity={r.severity} status={r.status} current={r.current} />
            <small className="risk-card-date">
              <time dateTime={r.createdAt}>{date(r.createdAt, p.timezone)}</time>
            </small>
          </div>
          <h2>{readableRiskText(r.title, links)}</h2>
          <p className="risk-lead">{readableRiskText(r.description, links)}</p>
          <div className="risk-layout">
            <section className="risk-section risk-evidence">
              <h3>
                <ListChecks size={16} aria-hidden /> Основания
              </h3>
              <ul>
                {r.evidence.map((s, i) => (
                  <li key={i}>{readableRiskText(s, links)}</li>
                ))}
              </ul>
            </section>
            <div className="risk-side">
              <section className="risk-section">
                <h3>
                  <TriangleAlert size={16} aria-hidden /> Возможные последствия
                </h3>
                <p>{readableRiskText(r.potentialConsequences, links)}</p>
              </section>
              <section className="risk-section">
                <h3>
                  <Lightbulb size={16} aria-hidden /> Рекомендации
                </h3>
                <ul className="risk-recommendations">
                  {r.recommendations.map((a, i) => (
                    <li key={i}>
                      <span>{readableRiskText(a.title, links)}</span>
                      <span className="risk-role">{roleLabels[a.responsibleRole]}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
          <div className="risk-card-footer">
            <details className="risk-related">
              <summary>Связанные задачи</summary>
              {[
                ...new Set([...r.relatedTasks.causeTaskIds, ...r.relatedTasks.affectedTaskIds]),
              ].map((id) => {
                const link = links.get(id)
                const caption = r.relatedTasks.causeTaskIds.includes(id)
                  ? 'Возможный источник'
                  : 'Под риском'
                return link?.readable ? (
                  <RelatedTask key={id} task={link} caption={caption} />
                ) : (
                  <p key={id} className="risk-related-missing">
                    {caption} ·{' '}
                    {link ? (
                      <>
                        <TaskCode code={link.code} /> {link.title}
                      </>
                    ) : (
                      'Нет доступа'
                    )}
                  </p>
                )
              })}
            </details>
            {data?.manage && r.current && (
              <label className="field risk-status-field">
                Статус риска
                <select
                  disabled={action.pending || result.loading}
                  value={r.status}
                  onChange={(e) =>
                    void action.save(
                      path + '/risks/' + r.id,
                      'PATCH',
                      { status: e.target.value, version: r.version },
                      result.reload,
                      'Статус изменён',
                    )
                  }
                >
                  {Object.entries(riskStatuses).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </article>
      ))}
      {data && <LoadMore {...result} />}
    </div>
  )
}
export function RisksPage() {
  const [params] = useSearchParams()
  const level = params.get('severity') ?? ''
  const severity = Object.hasOwn(levels, level) ? level : ''
  const task = params.get('task') || undefined
  const focus = params.get('risk') || undefined
  return (
    <Workspace>
      <div className="tc-stack">
        {task && <BackLink to={'/tasks/' + encodeURIComponent(task)} label="К задаче" />}
        <Risks
          key={(task ?? '') + severity}
          initialSeverity={severity}
          task={task ? encodeURIComponent(task) : undefined}
          focus={focus}
        />
      </div>
    </Workspace>
  )
}
