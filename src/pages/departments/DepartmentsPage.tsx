import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  createDepartmentTask,
  getDepartments,
  getDepartmentTasks,
  getWorks,
  updateDepartmentTask,
  type DepartmentTaskStatus,
  type DepartmentTaskUpdatePayload,
  type DepartmentTaskView,
  type DepartmentView,
  type WorkView,
} from '../../api/construction'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Loader } from '../../components/ui/Loader'
import { useAppLayout } from '../../layouts/useAppLayout'

const statusLabels: Record<DepartmentTaskStatus, string> = {
  OPEN: 'Открыта',
  IN_PROGRESS: 'В работе',
  BLOCKED: 'Заблокирована',
  IN_REVIEW: 'На проверке',
  COMPLETED: 'Готова',
}
const statusOptions = Object.entries(statusLabels) as [DepartmentTaskStatus, string][]
const defaultDueDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
function dateLabel(value: string | null) {
  if (!value) return 'Не задана'
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(value + 'T12:00:00'))
}

function TaskCard({
  task,
  canUpdate,
  onSave,
}: {
  task: DepartmentTaskView
  canUpdate: boolean
  onSave: (taskId: string, payload: DepartmentTaskUpdatePayload) => Promise<void>
}) {
  const [status, setStatus] = useState(task.status)
  const [expectedReadyDate, setExpectedReadyDate] = useState(task.expectedReadyDate || '')
  const [blockerReason, setBlockerReason] = useState(task.blockerReason || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      await onSave(task.id, {
        status,
        expectedReadyDate: expectedReadyDate || undefined,
        blockerReason: status === 'BLOCKED' ? blockerReason.trim() : undefined,
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось обновить задачу.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="panel department-task-card">
      <div className="department-task-heading">
        <div>
          <span className="eyebrow">{task.departmentName}</span>
          <h3>{task.title}</h3>
        </div>
        <span className={`status-tag task-status-${task.status.toLowerCase()}`}>{statusLabels[task.status]}</span>
      </div>
      {task.description && <p className="muted">{task.description}</p>}
      <div className="task-card-meta">
        <span><Icon name="calendar" size={15} /> Срок: {dateLabel(task.dueDate)}</span>
        <span><Icon name="clock" size={15} /> Готовность: {dateLabel(task.expectedReadyDate)}</span>
      </div>
      {task.linkedWorkCodes.length > 0 && (
        <div className="linked-work-codes">
          <span>Связанные работы</span>
          {task.linkedWorkCodes.map((code) => <span className="work-code" key={code}>{code}</span>)}
        </div>
      )}
      {task.blockerReason && <div className="notice notice-warning"><Icon name="alert" size={16} /> {task.blockerReason}</div>}
      {canUpdate && (
        <div className="task-edit-area">
          <div className="form-grid form-grid-two">
            <label>Статус
              <select value={status} onChange={(event) => setStatus(event.target.value as DepartmentTaskStatus)}>
                {statusOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </label>
            <label>Ожидаемая готовность
              <input type="date" value={expectedReadyDate} onChange={(event) => setExpectedReadyDate(event.target.value)} />
            </label>
          </div>
          {status === 'BLOCKED' && (
            <label>Причина блокировки
              <input required value={blockerReason} onChange={(event) => setBlockerReason(event.target.value)} placeholder="Что мешает выполнить задачу?" />
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <Button secondary disabled={saving || (status === 'BLOCKED' && !blockerReason.trim())}
              onClick={() => void save()}>{saving ? 'Сохраняем…' : 'Сохранить статус'}</Button>
          </div>
        </div>
      )}
    </article>
  )
}

export function DepartmentsPage() {
  const { selectedProjectId, selectedProject, user, notify } = useAppLayout()
  const [tasks, setTasks] = useState<DepartmentTaskView[]>([])
  const [departments, setDepartments] = useState<DepartmentView[]>([])
  const [works, setWorks] = useState<WorkView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    departmentId: '',
    title: '',
    description: '',
    dueDate: defaultDueDate,
    expectedReadyDate: '',
    workId: '',
  })

  const role = selectedProject?.role
  const canCreate = role === 'PROJECT_MANAGER' || role === 'FOREMAN' || role === 'DEPARTMENT_HEAD'
  const availableDepartments = role === 'DEPARTMENT_HEAD'
    ? departments.filter((department) => department.id === selectedProject?.departmentId)
    : departments

  const loadData = useCallback(async () => {
    if (!selectedProjectId) {
      setTasks([])
      setDepartments([])
      setWorks([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [taskData, departmentData, workData] = await Promise.all([
        getDepartmentTasks(selectedProjectId),
        getDepartments(selectedProjectId),
        getWorks(selectedProjectId),
      ])
      setTasks(taskData)
      setDepartments(departmentData)
      setWorks(workData)
      setForm((current) => ({
        ...current,
        departmentId: current.departmentId || (role === 'DEPARTMENT_HEAD'
          ? selectedProject?.departmentId || ''
          : departmentData[0]?.id || ''),
        workId: current.workId || workData[0]?.id || '',
      }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить задачи отделов.')
    } finally {
      setLoading(false)
    }
  }, [selectedProjectId, selectedProject?.departmentId, role])

  useEffect(() => {
    void Promise.resolve().then(() => loadData())
  }, [loadData])

  const saveTask = async (taskId: string, payload: DepartmentTaskUpdatePayload) => {
    if (!selectedProjectId) return
    await updateDepartmentTask(selectedProjectId, taskId, payload)
    notify('Статус задачи обновлён.')
    await loadData()
  }

  const createTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedProjectId || !form.workId) return
    setSaving(true)
    setFormError('')
    try {
      await createDepartmentTask(selectedProjectId, {
        departmentId: form.departmentId,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        dueDate: form.dueDate,
        expectedReadyDate: form.expectedReadyDate || undefined,
        workIds: [form.workId],
      })
      notify('Задача отдела создана.')
      setShowCreate(false)
      setForm((current) => ({ ...current, title: '', description: '' }))
      await loadData()
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Не удалось создать задачу.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="panel page-loading"><Loader /><span>Загружаем задачи отделов…</span></div>

  return (
    <div className="construction-page">
      <div className="page-toolbar">
        <p className="muted">{tasks.length} задач обеспечения</p>
        {canCreate && <Button onClick={() => setShowCreate((value) => !value)}>
          <Icon name={showCreate ? 'close' : 'plus'} size={16} /> {showCreate ? 'Закрыть' : 'Новая задача'}
        </Button>}
      </div>

      {showCreate && canCreate && (
        <form className="panel construction-form" onSubmit={createTask}>
          <div className="section-heading"><div><span className="eyebrow">ОБЕСПЕЧЕНИЕ РАБОТ</span><h2>Новая задача отдела</h2></div></div>
          <div className="form-grid form-grid-two">
            <label>Отдел<select required value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              {availableDepartments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
            </select></label>
            <label>Связанная работа<select required value={form.workId} onChange={(e) => setForm({ ...form, workId: e.target.value })}>
              {works.map((work) => <option key={work.id} value={work.id}>{work.code} · {work.title}</option>)}
            </select></label>
            <label>Название<input required maxLength={220} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Подтвердить поставку материалов" /></label>
            <label>Срок выполнения<input required type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label>
            <label>Ожидаемая готовность<input type="date" value={form.expectedReadyDate} onChange={(e) => setForm({ ...form, expectedReadyDate: e.target.value })} /></label>
          </div>
          <label>Описание<input maxLength={1200} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="form-actions"><Button type="submit" disabled={saving || !form.departmentId || !form.workId}>{saving ? 'Создаём…' : 'Создать задачу'}</Button></div>
        </form>
      )}

      {error ? (
        <section className="panel empty-section"><p>{error}</p><Button secondary onClick={() => void loadData()}>Повторить</Button></section>
      ) : tasks.length ? (
        <div className="department-task-grid">
          {tasks.map((task) => {
            const canUpdateTask = role === 'PROJECT_MANAGER' || role === 'FOREMAN'
              || (role === 'DEPARTMENT_HEAD' && selectedProject?.departmentId === task.departmentId)
              || (role === 'DEPARTMENT_MEMBER' && task.assigneeUserId === user?.id)
            return <TaskCard key={task.id} task={task} canUpdate={canUpdateTask} onSave={saveTask} />
          })}
        </div>
      ) : (
        <section className="panel empty-section">
          <Icon name="users" size={30} />
          <h2>Задач отделов пока нет</h2>
          <p>Создайте обеспечивающую задачу и свяжите её со строительной работой.</p>
        </section>
      )}
    </div>
  )
}
