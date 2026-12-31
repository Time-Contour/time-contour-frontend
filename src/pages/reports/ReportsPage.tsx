import { useState } from 'react'
import { CalendarDays, Check, ChevronRight, FileText, Plus, Search, X } from 'lucide-react'
import { date, query, states, type Feed, type PageResult, type Task } from '../../api/workspace'
import { useAppLayout } from '../../layouts/useAppLayout'
import { useDebounce, useMutation, useProjectPath, useResource } from '../../hooks/useWorkspace'
import { usePagedResource } from '../../hooks/usePagedResource'
import { Button } from '../../components/ui/Button'
import { Dialog, Load, LoadMore, Submit, Workspace } from '../../components/projects/Workspace'
import { RelatedTask, TaskCode } from '../../components/projects/TaskList'
import { AnalysisStatus } from '../../components/projects/AnalysisStatus'

type LinkedTask = Pick<Task, 'id' | 'code' | 'title'> & { readable: boolean }
type ShiftReport = {
  id: string
  authorMemberId: string
  authorName: string
  reportDate: string
  description: string
  createdAt: string
  updatedAt: string
  aiStatus: keyof typeof states
  aiAnalyzedAt: string | null
  version: number
  editable: boolean
}
type ReportDetail = { report: ShiftReport; tasks: LinkedTask[] }
type Editor = { kind: 'new' } | { kind: 'detail'; id: string }

function todayInProject(timezone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value
  return [value('year'), value('month'), value('day')].join('-')
}

function ReportTaskPicker({
  selected,
  onChange,
}: {
  selected: LinkedTask[]
  onChange: (tasks: LinkedTask[]) => void
}) {
  const path = useProjectPath()
  const [search, setSearch] = useState('')
  const stable = useDebounce(search)
  const list = usePagedResource<Feed>(path + '/tasks' + query({ q: stable }))
  const ids = new Set(selected.map((task) => task.id))
  return (
    <div className="candidate-picker">
      <div className="tc-row">
        <strong>Задачи смены</strong>
        <span className="table-count">{selected.length}</span>
      </div>
      {selected.length > 0 && (
        <div className="report-selected-tasks">
          {selected.map((task) => (
            <button
              type="button"
              className="report-selected-task"
              key={task.id}
              onClick={() => onChange(selected.filter((item) => item.id !== task.id))}
              aria-label={'Убрать задачу ' + task.title}
            >
              <span>
                <TaskCode code={task.code} /> {task.title}
              </span>
              <X size={15} aria-hidden />
            </button>
          ))}
        </div>
      )}
      <div className="candidate-search">
        <Search size={18} aria-hidden />
        <input
          type="search"
          aria-label="Найти задачу"
          placeholder="Код или название"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <Load state={list} />
      {list.data && (
        <div className="candidate-results">
          {list.data.items.map((task) => {
            const checked = ids.has(task.id)
            return (
              <button
                type="button"
                className="candidate-row report-task-option"
                key={task.id}
                aria-pressed={checked}
                onClick={() =>
                  onChange(
                    checked
                      ? selected.filter((item) => item.id !== task.id)
                      : [
                          ...selected,
                          { id: task.id, title: task.title, code: task.code, readable: true },
                        ],
                  )
                }
              >
                <span className="candidate-avatar">
                  <FileText size={17} aria-hidden />
                </span>
                <span className="candidate-identity">
                  <small>
                    <TaskCode code={task.code} />
                  </small>
                  <strong>{task.title}</strong>
                </span>
                {checked ? (
                  <Check size={18} className="candidate-check" aria-hidden />
                ) : (
                  <Plus size={18} className="candidate-arrow" aria-hidden />
                )}
              </button>
            )
          })}
          {!list.data.items.length && <span className="candidate-empty">Задачи не найдены</span>}
        </div>
      )}
      <LoadMore {...list} />
    </div>
  )
}

function ReportEditor({
  detail,
  close,
  done,
}: {
  detail?: ReportDetail
  close: () => void
  done: (id: string) => void
}) {
  const path = useProjectPath()
  const { selectedProject, notify } = useAppLayout()
  const action = useMutation()
  const report = detail?.report
  const today = todayInProject(selectedProject?.timezone ?? 'UTC')
  const [tasks, setTasks] = useState<LinkedTask[]>(detail?.tasks ?? [])
  const [description, setDescription] = useState(report?.description ?? '')
  const [reportDate, setReportDate] = useState(report?.reportDate ?? today)
  return (
    <Dialog
      title={report ? 'Редактировать отчёт' : 'Новый сменный отчёт'}
      close={close}
      busy={action.pending}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!tasks.length) {
            notify('Выберите хотя бы одну задачу.')
            return
          }
          if (!description.trim()) {
            notify('Добавьте описание смены.')
            return
          }
          void action.save<string>(
            path + '/reports' + (report ? '/' + report.id : ''),
            report ? 'PUT' : 'POST',
            {
              reportDate,
              description: description.trim(),
              taskIds: tasks.map((task) => task.id),
              version: report?.version,
            },
            (id) => done(report?.id ?? id),
            'Отчёт сохранён',
          )
        }}
      >
        <label>
          Дата смены
          <input
            type="date"
            required
            max={today}
            value={reportDate}
            readOnly={!!report}
            onChange={(event) => setReportDate(event.target.value)}
          />
        </label>
        <label>
          Описание смены
          <textarea
            required
            maxLength={4000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Укажите выполненный объём, состав смены и причины простоев, если они были."
            rows={4}
          />
        </label>
        <ReportTaskPicker selected={tasks} onChange={setTasks} />
        <Submit state={action} label="Сохранить отчёт" />
      </form>
    </Dialog>
  )
}

function ReportCard({ id, close, saved }: { id: string; close: () => void; saved: () => void }) {
  const path = useProjectPath()
  const resource = useResource<ReportDetail>(path + '/reports/' + id)
  const [editing, setEditing] = useState(false)
  const detail = resource.data
  if (editing && detail)
    return (
      <ReportEditor
        detail={detail}
        close={() => setEditing(false)}
        done={() => {
          setEditing(false)
          resource.reload()
          saved()
        }}
      />
    )
  return (
    <Dialog title="Сменный отчёт" close={close}>
      <Load state={resource} />
      {detail && (
        <div className="tc-stack">
          <div className="report-detail-heading">
            <h2>{date(detail.report.reportDate)}</h2>
            <small>{detail.report.authorName}</small>
            <AnalysisStatus status={detail.report.aiStatus} />
          </div>
          <p className="report-description">{detail.report.description}</p>
          <div className="tc-stack">
            <strong>Связанные задачи</strong>
            {detail.tasks.map((task) => (
              <RelatedTask key={task.id} task={task} />
            ))}
            {!detail.tasks.length && <small>Нет доступных задач</small>}
          </div>
          {detail.report.editable && (
            <Button onClick={() => setEditing(true)}>Редактировать</Button>
          )}
        </div>
      )}
    </Dialog>
  )
}

function ReportList() {
  const path = useProjectPath()
  const { selectedProject } = useAppLayout()
  const reports = usePagedResource<PageResult<ShiftReport>>(
    selectedProject?.memberId ? path + '/reports' : null,
  )
  const [editor, setEditor] = useState<Editor>()
  if (!selectedProject?.memberId)
    return <p className="panel tc-card">Отчёты доступны участникам проекта.</p>
  return (
    <div className="tc-stack">
      <div className="tc-row">
        <Button onClick={() => setEditor({ kind: 'new' })}>
          <Plus size={17} aria-hidden /> Создать отчёт
        </Button>
      </div>
      <Load state={reports} />
      {reports.data && (
        <section className="panel tc-card report-list">
          {reports.data.items.length ? (
            <>
              <strong>
                {selectedProject.role === 'PROJECT_MANAGER' ? 'Все отчёты проекта' : 'Мои отчёты'}{' '}
                <span className="table-count">
                  {reports.data.items.length} из {reports.data.total}
                </span>
              </strong>
              <div className="report-list-heading" aria-hidden>
                <span>Дата и автор</span>
                <span>AI-анализ</span>
                <span />
              </div>
              {reports.data.items.map((report) => (
                <div className="report-list-row tc-page-item" key={report.id}>
                  <div className="report-list-title">
                    <span className="report-date-icon">
                      <CalendarDays size={20} aria-hidden />
                    </span>
                    <div>
                      <strong>{date(report.reportDate)}</strong>
                      <small>{report.authorName}</small>
                    </div>
                  </div>
                  <AnalysisStatus status={report.aiStatus} />
                  <button
                    type="button"
                    className="tc-action"
                    onClick={() => setEditor({ kind: 'detail', id: report.id })}
                  >
                    Открыть <ChevronRight size={17} aria-hidden />
                  </button>
                </div>
              ))}
              <LoadMore {...reports} />
            </>
          ) : (
            <div className="empty-section">
              <FileText size={28} aria-hidden />
              <h2>Пока нет отчётов</h2>
              <Button secondary onClick={() => setEditor({ kind: 'new' })}>
                Создать первый отчёт
              </Button>
            </div>
          )}
        </section>
      )}
      {editor?.kind === 'new' && (
        <ReportEditor
          close={() => setEditor(undefined)}
          done={(id) => {
            reports.reload()
            setEditor({ kind: 'detail', id })
          }}
        />
      )}
      {editor?.kind === 'detail' && (
        <ReportCard id={editor.id} close={() => setEditor(undefined)} saved={reports.reload} />
      )}
    </div>
  )
}

export function ReportsPage() {
  return (
    <Workspace>
      <ReportList />
    </Workspace>
  )
}
