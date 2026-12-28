import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  analyzeRisk,
  createRiskDecision,
  getRisks,
  type RiskAnalysisView,
  type RiskLevel,
  type WorkView,
} from '../../api/construction'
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
const defaultFollowUpDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
const sourceLabels: Record<string, string> = {
  LOCAL_MOCK: 'Локальная демонстрация',
  DEEPSEEK: 'DeepSeek',
  RULES_FALLBACK: 'Резервные правила',
}
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })

function dateLabel(value: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(value + 'T12:00:00'))
}

function RiskWorkCard({
  work,
  active,
  onSelect,
}: {
  work: WorkView
  active: boolean
  onSelect: () => void
}) {
  return (
    <button className={`panel risk-select-card ${active ? 'is-selected' : ''}`} onClick={onSelect}>
      <div className="risk-card-top">
        <span className="work-code">{work.code}</span>
        <span className={`status-tag risk-${work.riskLevel.toLowerCase()}`}>{riskLabels[work.riskLevel]}</span>
      </div>
      <strong>{work.title}</strong>
      <small>{work.location || 'Участок не указан'}</small>
      <div className="risk-card-bottom">
        <span>Прогноз: {dateLabel(work.forecastEndDate)}</span>
        {work.delayWorkingDays > 0 && <b>+{work.delayWorkingDays} раб. дн.</b>}
      </div>
    </button>
  )
}

export function RisksPage() {
  const { selectedProjectId, selectedProject, notify } = useAppLayout()
  const [risks, setRisks] = useState<WorkView[]>([])
  const [selectedWorkId, setSelectedWorkId] = useState('')
  const [analysis, setAnalysis] = useState<RiskAnalysisView | null>(null)
  const [loading, setLoading] = useState(true)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [analysisError, setAnalysisError] = useState('')
  const [formError, setFormError] = useState('')
  const [decision, setDecision] = useState('')
  const [action, setAction] = useState('')
  const [followUpDate, setFollowUpDate] = useState(defaultFollowUpDate)

  const canDecide = selectedProject?.role === 'PROJECT_MANAGER' || selectedProject?.role === 'FOREMAN'
  const selectedWork = risks.find((work) => work.id === selectedWorkId) ?? null

  const loadRisks = useCallback(async () => {
    if (!selectedProjectId) {
      setRisks([])
      setSelectedWorkId('')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await getRisks(selectedProjectId)
      setRisks(result)
      setSelectedWorkId((current) => result.some((work) => work.id === current) ? current : (result[0]?.id ?? ''))
      setAnalysis(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить риски.')
    } finally {
      setLoading(false)
    }
  }, [selectedProjectId])

  useEffect(() => {
    void Promise.resolve().then(() => loadRisks())
  }, [loadRisks])

  const runAnalysis = async () => {
    if (!selectedProjectId || !selectedWorkId) return
    setAnalysisLoading(true)
    setAnalysisError('')
    setAnalysis(null)
    try {
      setAnalysis(await analyzeRisk(selectedProjectId, selectedWorkId))
    } catch (reason) {
      setAnalysisError(reason instanceof Error ? reason.message : 'Не удалось получить анализ риска.')
    } finally {
      setAnalysisLoading(false)
    }
  }

  const saveDecision = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedProjectId || !selectedWorkId) return
    setSaving(true)
    setFormError('')
    try {
      await createRiskDecision(selectedProjectId, selectedWorkId, {
        decision: decision.trim(),
        action: action.trim(),
        followUpDate: followUpDate || undefined,
      })
      notify('Решение сохранено в журнале проекта.')
      setDecision('')
      setAction('')
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Не удалось сохранить решение.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="panel page-loading"><Loader /><span>Анализируем состояние работ…</span></div>

  if (error) {
    return <section className="panel empty-section"><p>{error}</p><Button secondary onClick={() => void loadRisks()}>Повторить</Button></section>
  }

  if (!risks.length) {
    return (
      <section className="panel empty-section">
        <Icon name="check" size={32} />
        <h2>Работ под риском не обнаружено</h2>
        <p>По текущим планам, отчётам и задачам обеспечения отклонения пока не выявлены.</p>
        <Button secondary onClick={() => void loadRisks()}>Обновить данные</Button>
      </section>
    )
  }

  return (
    <div className="construction-page">
      <div className="risk-page-intro">
        <p>Числовой прогноз рассчитывается backend по темпу, календарю и зависимостям. AI помогает объяснить причины и предложить действия.</p>
      </div>
      <div className="risk-analysis-layout">
        <section className="risk-work-list-panel">
          <div className="section-heading">
            <div><span className="eyebrow">ТРЕБУЮТ ВНИМАНИЯ</span><h2>Работы под риском</h2></div>
            <span className="table-count">{risks.length}</span>
          </div>
          <div className="risk-select-list">
            {risks.map((work) => (
              <RiskWorkCard key={work.id} work={work} active={work.id === selectedWorkId}
                onSelect={() => { setSelectedWorkId(work.id); setAnalysis(null); setAnalysisError('') }} />
            ))}
          </div>
        </section>

        <div className="risk-analysis-main">
          {selectedWork && (
            <section className="panel dashboard-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">{selectedWork.code}</span>
                  <h2>{selectedWork.title}</h2>
                </div>
                <Link className="text-button" to={`/works/${selectedWork.id}`}>Карточка работы <Icon name="arrow" size={15} /></Link>
              </div>
              <div className="risk-facts-grid">
                <div><span>Плановое окончание</span><strong>{dateLabel(selectedWork.planEndDate)}</strong></div>
                <div><span>Прогноз</span><strong>{dateLabel(selectedWork.forecastEndDate)}</strong></div>
                <div><span>Остаток</span><strong>{numberFormat.format(Math.max(0, selectedWork.plannedVolume - selectedWork.completedVolume))} {selectedWork.unit}</strong></div>
                <div><span>Факт / требуемый темп</span><strong>{numberFormat.format(selectedWork.averageDailyOutput)} / {numberFormat.format(selectedWork.requiredDailyOutput)} {selectedWork.unit}/день</strong></div>
              </div>
              {selectedWork.riskReasons.length > 0 && (
                <div className="work-reasons"><strong>Факторы риска</strong><ul>{selectedWork.riskReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>
              )}
              <div className="form-actions">
                <Button onClick={() => void runAnalysis()} disabled={analysisLoading}>
                  <Icon name="sparkles" size={16} /> {analysisLoading ? 'Получаем анализ…' : 'Объяснить риск с AI'}
                </Button>
              </div>
              {analysisError && <p className="form-error" role="alert">{analysisError}</p>}
              {analysisLoading && <div className="inline-loading"><Loader /><span>Подготавливаем объяснение…</span></div>}
              {analysis && (
                <div className="ai-analysis-result">
                  <div className="ai-analysis-heading"><h3>Объяснение и рекомендации</h3><span className="source-tag">{sourceLabels[analysis.source] || analysis.source}</span></div>
                  <p>{analysis.summary}</p>
                  <div className="analysis-columns">
                    <div><strong>Причины</strong><ul>{analysis.causes.map((cause) => <li key={cause}>{cause}</li>)}</ul></div>
                    <div><strong>Возможные действия</strong>
                      <div className="recommendation-list">
                        {analysis.recommendedActions.map((item) => (
                          <article className="recommendation-card" key={item.title}>
                            <strong>{item.title}</strong>
                            <p>{item.reason}</p>
                            <small>{item.responsibleRole} · в течение {item.dueInDays} дн.</small>
                          </article>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {canDecide && selectedWork && (
            <form className="panel construction-form decision-form" onSubmit={saveDecision}>
              <div className="section-heading"><div><span className="eyebrow">РЕШЕНИЕ РУКОВОДИТЕЛЯ</span><h2>Зафиксировать действие</h2></div></div>
              <label>Принятое решение<input required maxLength={500} value={decision} onChange={(e) => setDecision(e.target.value)} placeholder="Например, усилить контроль поставки" /></label>
              <label>Поручение / следующее действие<textarea required rows={2} maxLength={1000} value={action} onChange={(e) => setAction(e.target.value)} placeholder="Что необходимо сделать и какой результат ожидается?" /></label>
              <label>Дата повторного контроля<input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="form-actions"><Button type="submit" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить решение'}</Button></div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
