import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  acceptWork,
  addWorkReport,
  getWork,
  returnWork,
  submitWorkForReview,
  type WorkDetailView,
  type WorkStatus,
} from '../../api/construction'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Loader } from '../../components/ui/Loader'
import { useAppLayout } from '../../layouts/useAppLayout'

const statusLabels: Record<WorkStatus, string> = {
  PLANNED: 'Запланирована',
  READY: 'Готова к началу',
  IN_PROGRESS: 'В работе',
  BLOCKED: 'Заблокирована',
  ON_REVIEW: 'На приёмке',
  ACCEPTED: 'Принята',
}
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })

function dateLabel(value: string | null | undefined) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(value + 'T12:00:00'))
}

export function WorkDetailPage() {
  const { workId = '' } = useParams()
  const { selectedProjectId, selectedProject, notify } = useAppLayout()
  const [detail, setDetail] = useState<WorkDetailView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [report, setReport] = useState({
    reportDate: new Date().toISOString().slice(0, 10),
    completedVolume: '',
    workerCount: '3',
    downtimeHours: '0',
    downtimeReason: '',
    comment: '',
  })

  const role = selectedProject?.role
  const canReport = role === 'PROJECT_MANAGER' || role === 'FOREMAN' || role === 'BRIGADIER'
  const canReview = role === 'PROJECT_MANAGER' || role === 'FOREMAN'

  const loadWork = useCallback(async () => {
    if (!selectedProjectId || !workId) {
      setDetail(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setDetail(await getWork(selectedProjectId, workId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить карточку работы.')
    } finally {
      setLoading(false)
    }
  }, [selectedProjectId, workId])

  useEffect(() => {
    void Promise.resolve().then(() => loadWork())
  }, [loadWork])

  const saveReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedProjectId || !detail) return
    setSaving(true)
    setFormError('')
    try {
      await addWorkReport(selectedProjectId, workId, {
        reportDate: report.reportDate,
        completedVolume: Number(report.completedVolume),
        workerCount: Number(report.workerCount),
        downtimeHours: Number(report.downtimeHours),
        downtimeReason: report.downtimeReason.trim() || undefined,
        comment: report.comment.trim() || undefined,
      })
      notify('Сменный отчёт сохранён. Прогноз будет пересчитан.')
      setReport((current) => ({ ...current, completedVolume: '', downtimeHours: '0', downtimeReason: '', comment: '' }))
      await loadWork()
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Не удалось сохранить отчёт.')
    } finally {
      setSaving(false)
    }
  }

  const runAction = async (action: () => Promise<void>, successMessage: string) => {
    setSaving(true)
    setFormError('')
    try {
      await action()
      notify(successMessage)
      await loadWork()
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Не удалось выполнить действие.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="panel page-loading"><Loader /><span>Загружаем карточку работы…</span></div>
  if (error || !detail) {
    return (
      <section className="panel empty-section">
        <Icon name="info" size={30} />
        <h2>Карточка работы недоступна</h2>
        <p>{error || 'Работа не найдена в выбранном проекте.'}</p>
        <div className="form-actions">
          <Button secondary onClick={() => void loadWork()}>Повторить</Button>
          <Link className="text-button" to="/works">К списку работ</Link>
        </div>
      </section>
    )
  }

  const work = detail.work
  const remaining = Math.max(0, work.plannedVolume - work.completedVolume)
  const isComplete = remaining <= 0

  return (
    <div className="construction-page">
      <div className="detail-back-row">
        <Link className="text-button" to="/works"><Icon name="arrow" size={15} /> Все работы</Link>
        <span className="work-code">{work.code}</span>
      </div>

      <section className="panel work-detail-hero">
        <div className="work-detail-title">
          <div>
            <span className={`status-tag work-status-${work.status.toLowerCase()}`}>{statusLabels[work.status]}</span>
            <h2>{work.title}</h2>
            <p>{work.location || 'Участок не указан'}{work.crewName ? ` · ${work.crewName}` : ''}</p>
          </div>
          <span className={`status-tag risk-${work.riskLevel.toLowerCase()}`}>{work.riskLevel}</span>
        </div>
        <div className="work-detail-progress">
          <div className="work-progress-label">
            <span>Фактический объём</span>
            <strong>{numberFormat.format(work.completedVolume)} / {numberFormat.format(work.plannedVolume)} {work.unit}</strong>
          </div>
          <div className="progress-track progress-track-large"><span style={{ width: `${work.progressPercent}%` }} /></div>
          <div className="detail-metrics">
            <div><span>Плановое окончание</span><strong>{dateLabel(work.planEndDate)}</strong></div>
            <div><span>Прогноз окончания</span><strong>{dateLabel(work.forecastEndDate)}</strong></div>
            <div><span>Осталось выполнить</span><strong>{numberFormat.format(remaining)} {work.unit}</strong></div>
            <div><span>Средний темп</span><strong>{numberFormat.format(work.averageDailyOutput)} {work.unit}/день</strong></div>
          </div>
        </div>
        {work.crewConflict && (
          <div className="notice notice-warning"><Icon name="users" size={17} /> У этой бригады есть пересекающиеся назначения по датам.</div>
        )}
        {work.riskReasons.length > 0 && (
          <div className="work-reasons">
            <strong>Что влияет на прогноз</strong>
            <ul>{work.riskReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          </div>
        )}
      </section>

      <div className="detail-columns">
        <div className="detail-main-column">
          {canReport && work.status !== 'ACCEPTED' && work.status !== 'ON_REVIEW' && (
            <form className="panel construction-form" onSubmit={saveReport}>
              <div className="section-heading">
                <div><span className="eyebrow">ФАКТ ЗА СМЕНУ</span><h2>Добавить отчёт</h2></div>
              </div>
              <div className="form-grid form-grid-two">
                <label>Дата отчёта<input required type="date" max={new Date().toISOString().slice(0, 10)} value={report.reportDate} onChange={(e) => setReport({ ...report, reportDate: e.target.value })} /></label>
                <label>Выполнено, {work.unit}<input required type="number" min="0.001" max={remaining} step="0.001" value={report.completedVolume} onChange={(e) => setReport({ ...report, completedVolume: e.target.value })} placeholder="15" /></label>
                <label>Численность бригады<input required type="number" min="1" max="200" value={report.workerCount} onChange={(e) => setReport({ ...report, workerCount: e.target.value })} /></label>
                <label>Простой, часов<input required type="number" min="0" max="24" step="0.25" value={report.downtimeHours} onChange={(e) => setReport({ ...report, downtimeHours: e.target.value })} /></label>
              </div>
              <label>Причина простоя<input maxLength={300} value={report.downtimeReason} onChange={(e) => setReport({ ...report, downtimeReason: e.target.value })} placeholder="Например, ожидание материалов" /></label>
              <label>Комментарий<textarea rows={2} maxLength={1200} value={report.comment} onChange={(e) => setReport({ ...report, comment: e.target.value })} /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="form-actions"><Button type="submit" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить отчёт'}</Button></div>
            </form>
          )}

          {work.status === 'ON_REVIEW' && canReview && (
            <section className="panel construction-form">
              <div className="section-heading"><div><span className="eyebrow">ПРИЁМКА</span><h2>Работа ожидает проверки</h2></div></div>
              <label>Комментарий при возврате<textarea rows={2} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Укажите, что необходимо исправить" /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="form-actions">
                <Button disabled={saving} onClick={() => void runAction(
                  () => acceptWork(selectedProjectId!, workId),
                  'Работа принята.',
                )}><Icon name="check" size={16} /> Принять работу</Button>
                <Button secondary disabled={saving || !reviewComment.trim()} onClick={() => void runAction(
                  () => returnWork(selectedProjectId!, workId, reviewComment.trim()),
                  'Работа возвращена на доработку.',
                )}>Вернуть на доработку</Button>
              </div>
            </section>
          )}

          {isComplete && work.status !== 'ACCEPTED' && work.status !== 'ON_REVIEW' && canReport && (
            <div className="notice notice-success">
              <Icon name="check" size={18} />
              Объём выполнен. Передайте работу на приёмку.
              <Button secondary disabled={saving} onClick={() => void runAction(
                () => submitWorkForReview(selectedProjectId!, workId),
                'Работа передана на приёмку.',
              )}>Передать на приёмку</Button>
            </div>
          )}

          <section className="panel dashboard-section">
            <div className="section-heading"><div><span className="eyebrow">ИСТОРИЯ ВЫПОЛНЕНИЯ</span><h2>Сменные отчёты</h2></div><span className="table-count">{detail.reports.length} записей</span></div>
            {detail.reports.length > 0 ? (
              <div className="report-list">
                {detail.reports.map((item) => (
                  <article className="report-row" key={item.id}>
                    <div className="report-date"><strong>{dateLabel(item.reportDate)}</strong><small>{item.workerCount} чел. · простой {numberFormat.format(item.downtimeHours)} ч</small></div>
                    <div className="report-volume"><strong>+{numberFormat.format(item.completedVolume)} {work.unit}</strong><small>{item.downtimeReason || item.comment || 'Без комментария'}</small></div>
                  </article>
                ))}
              </div>
            ) : <div className="inline-empty"><Icon name="calendar" size={20} /><span>Сменные отчёты ещё не добавлены.</span></div>}
          </section>
        </div>

        <aside className="detail-side-column">
          <section className="panel dashboard-section">
            <div className="section-heading"><div><span className="eyebrow">ПЛАНИРОВАНИЕ</span><h2>Зависимости</h2></div></div>
            <div className="dependency-group">
              <strong>Предшествующие работы</strong>
              {detail.predecessorWorks.length ? detail.predecessorWorks.map((item) => <p key={item}>{item}</p>) : <small>Нет предшественников</small>}
            </div>
            <div className="dependency-group">
              <strong>Последующие работы</strong>
              {detail.successorWorks.length ? detail.successorWorks.map((item) => <p key={item}>{item}</p>) : <small>Нет последующих работ</small>}
            </div>
          </section>
          <section className="panel dashboard-section">
            <div className="section-heading"><div><span className="eyebrow">ГОТОВНОСТЬ</span><h2>Задачи обеспечения</h2></div></div>
            {detail.linkedTasks.length ? detail.linkedTasks.map((task) => (
              <div className="linked-task-row" key={task.id}>
                <strong>{task.title}</strong>
                <small>{task.departmentName} · {task.status === 'COMPLETED' ? 'Готова' : task.status === 'BLOCKED' ? 'Блокировка' : 'В работе'}</small>
              </div>
            )) : <small className="muted">Связанных задач отделов нет.</small>}
          </section>
        </aside>
      </div>
    </div>
  )
}
