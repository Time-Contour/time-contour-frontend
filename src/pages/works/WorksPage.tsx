import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createWork, getWorks, type WorkCreatePayload, type WorkStatus, type WorkView } from '../../api/construction'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Loader } from '../../components/ui/Loader'
import { useAppLayout } from '../../layouts/useAppLayout'

const riskLabels: Record<string, string> = {
  LOW: 'Низкий',
  MEDIUM: 'Средний',
  HIGH: 'Высокий',
  CRITICAL: 'Критический',
  INSUFFICIENT_DATA: 'Нет данных',
}
const statusLabels: Record<WorkStatus, string> = {
  PLANNED: 'Запланирована',
  READY: 'Готова к началу',
  IN_PROGRESS: 'В работе',
  BLOCKED: 'Заблокирована',
  ON_REVIEW: 'На приёмке',
  ACCEPTED: 'Принята',
}
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

function dateLabel(value: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(new Date(value + 'T12:00:00'))
}

function WorkCard({ work }: { work: WorkView }) {
  return (
    <Link to={`/works/${work.id}`} className="panel work-card">
      <div className="work-card-heading">
        <span className="work-code">{work.code}</span>
        <span className={`status-tag risk-${work.riskLevel.toLowerCase()}`}>{riskLabels[work.riskLevel]}</span>
      </div>
      <h3>{work.title}</h3>
      <p className="muted">{work.location || 'Участок не указан'}</p>
      <div className="work-progress-label">
        <span>{numberFormat.format(work.completedVolume)} / {numberFormat.format(work.plannedVolume)} {work.unit}</span>
        <strong>{work.progressPercent}%</strong>
      </div>
      <div className="progress-track"><span style={{ width: `${work.progressPercent}%` }} /></div>
      <div className="work-card-footer">
        <span className={`status-tag work-status-${work.status.toLowerCase()}`}>{statusLabels[work.status]}</span>
        <span>План: {dateLabel(work.planEndDate)}</span>
      </div>
      {(work.crewConflict || work.delayWorkingDays > 0) && (
        <div className="work-card-alerts">
          {work.crewConflict && <span><Icon name="users" size={14} /> Пересечение бригады</span>}
          {work.delayWorkingDays > 0 && <span><Icon name="clock" size={14} /> +{work.delayWorkingDays} раб. дн.</span>}
        </div>
      )}
    </Link>
  )
}

export function WorksPage() {
  const { selectedProjectId, notify } = useAppLayout()
  const [works, setWorks] = useState<WorkView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showCreate, setShowCreate] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({
    code: '',
    title: '',
    location: '',
    unit: 'м²',
    plannedVolume: '100',
    planStartDate: today,
    planEndDate: today,
    crewName: '',
    description: '',
  })

  const loadWorks = useCallback(async () => {
    if (!selectedProjectId) {
      setWorks([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setWorks(await getWorks(selectedProjectId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить список работ.')
    } finally {
      setLoading(false)
    }
  }, [selectedProjectId])

  useEffect(() => {
    void Promise.resolve().then(() => loadWorks())
  }, [loadWorks])

  const filteredWorks = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ru-RU')
    return works.filter((work) => {
      const matchesStatus = statusFilter === 'ALL' || work.status === statusFilter
      const matchesQuery = !normalized || [work.code, work.title, work.location, work.crewName]
        .some((value) => value?.toLocaleLowerCase('ru-RU').includes(normalized))
      return matchesStatus && matchesQuery
    })
  }, [works, query, statusFilter])

  const saveWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedProjectId) return
    setSaving(true)
    setFormError('')
    try {
      const payload: WorkCreatePayload = {
        code: form.code.trim(),
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        location: form.location.trim() || undefined,
        unit: form.unit.trim(),
        plannedVolume: Number(form.plannedVolume),
        planStartDate: form.planStartDate,
        planEndDate: form.planEndDate,
        crewName: form.crewName.trim() || undefined,
      }
      await createWork(selectedProjectId, payload)
      setShowCreate(false)
      setForm((current) => ({ ...current, code: '', title: '', description: '' }))
      notify('Работа добавлена в график.')
      await loadWorks()
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Не удалось создать работу.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="panel page-loading"><Loader /><span>Загружаем работы…</span></div>
  }

  return (
    <div className="construction-page">
      <div className="page-toolbar">
        <div>
          <p className="muted">{works.length} работ в текущем проекте</p>
        </div>
        <Button onClick={() => setShowCreate((value) => !value)}>
          <Icon name={showCreate ? 'close' : 'plus'} size={16} />
          {showCreate ? 'Закрыть' : 'Добавить работу'}
        </Button>
      </div>

      {showCreate && (
        <form className="panel construction-form work-create-form" onSubmit={saveWork}>
          <div className="section-heading">
            <div><span className="eyebrow">ПЛАНИРОВАНИЕ</span><h2>Новая работа</h2></div>
          </div>
          <div className="form-grid form-grid-two">
            <label>Код<input required maxLength={40} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="W-007" /></label>
            <label>Название<input required maxLength={220} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Монтаж перегородок" /></label>
            <label>Участок<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Корпус А, этаж 3" /></label>
            <label>Бригада<input value={form.crewName} onChange={(e) => setForm({ ...form, crewName: e.target.value })} placeholder="Отделочники №1" /></label>
            <label>Плановый объём<input required type="number" min="0.001" step="0.001" value={form.plannedVolume} onChange={(e) => setForm({ ...form, plannedVolume: e.target.value })} /></label>
            <label>Единица измерения<input required maxLength={24} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></label>
            <label>Начало<input required type="date" value={form.planStartDate} onChange={(e) => setForm({ ...form, planStartDate: e.target.value })} /></label>
            <label>Окончание<input required type="date" min={form.planStartDate} value={form.planEndDate} onChange={(e) => setForm({ ...form, planEndDate: e.target.value })} /></label>
          </div>
          <label>Описание<textarea rows={2} maxLength={1500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="form-actions">
            <Button type="submit" disabled={saving}>{saving ? 'Сохраняем…' : 'Создать работу'}</Button>
            <Button secondary onClick={() => setShowCreate(false)}>Отмена</Button>
          </div>
        </form>
      )}

      <div className="work-filters">
        <label className="search-field">
          <Icon name="search" size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Поиск по коду, названию или участку" />
        </label>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Фильтр по статусу">
          <option value="ALL">Все статусы</option>
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {error ? (
        <div className="panel empty-section"><p>{error}</p><Button secondary onClick={() => void loadWorks()}>Повторить</Button></div>
      ) : filteredWorks.length > 0 ? (
        <div className="work-card-grid">{filteredWorks.map((work) => <WorkCard key={work.id} work={work} />)}</div>
      ) : (
        <div className="panel empty-section">
          <Icon name="works" size={30} />
          <h2>{works.length ? 'Работы не найдены' : 'В проекте пока нет работ'}</h2>
          <p>{works.length ? 'Измените поисковый запрос или фильтр.' : 'Добавьте первую работу, чтобы начать вести план и факт.'}</p>
        </div>
      )}
    </div>
  )
}
