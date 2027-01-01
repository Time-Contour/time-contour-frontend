import { usePagedResource } from '../../hooks/usePagedResource'
import { useState } from 'react'
import { query, type Task, type Feed, type Tree } from '../../api/workspace'
import { useProjectPath, useDebounce, useMutation } from '../../hooks/useWorkspace'
import { Dialog, Load, Submit, LoadMore } from '../../components/projects/Workspace'
import { TaskCode } from '../../components/projects/TaskList'
import { Button } from '../../components/ui/Button'
import { FileText, Plus, Search } from 'lucide-react'

export function RelatedSearch({
  omit = [],
  choose,
}: {
  omit?: string[]
  choose: (task: Task) => void
}) {
  const path = useProjectPath()
  const [q, set] = useState('')
  const [opened, open] = useState(false)
  const stable = useDebounce(q)
  const list = usePagedResource<Feed>(
    opened && stable === q ? path + '/tasks' + query({ q }) : null,
  )
  const options = list.data?.items.filter((t) => !omit.includes(t.id))
  return (
    <details
      className="candidate-picker task-link-picker"
      onToggle={(e) => open(e.currentTarget.open)}
    >
      <summary>Связать с задачей</summary>
      <div className="candidate-search">
        <Search size={18} aria-hidden />
        <input
          aria-label="Найти задачу"
          type="search"
          value={q}
          placeholder="Код или название"
          onChange={(e) => {
            set(e.target.value)
          }}
        />
      </div>
      <Load state={list} />
      <div className="candidate-results">
        {options?.map((t) => (
          <button
            className="candidate-row tc-page-item"
            type="button"
            key={t.id}
            onClick={() => choose(t)}
          >
            <span className="candidate-avatar">
              <FileText size={17} aria-hidden />
            </span>
            <span className="candidate-identity">
              <small>
                <TaskCode code={t.code} />
              </small>
              <strong>{t.title}</strong>
            </span>
            <Plus className="candidate-arrow" size={17} aria-hidden />
          </button>
        ))}
      </div>
      {options?.length === 0 && <small>Нет доступных задач на странице</small>}
      <LoadMore {...list} />
    </details>
  )
}
export function TaskEditor({
  task,
  tree,
  allowed,
  close,
  done,
  closing,
}: {
  task?: Task
  tree: Tree
  allowed: string[]
  close: () => void
  done: (id: string) => void
  closing?: boolean
}) {
  const path = useProjectPath()
  const action = useMutation()
  const [dept, set] = useState(task?.departmentId ?? '')
  const [related, select] = useState<Task[]>([])
  const people = new Map(tree.members.map((m) => [m.id, m]))
  const actor = tree.members.find((member) => member.id === tree.memberId)
  const departments = tree.departments.filter((department) => allowed.includes(department.id))
  return (
    <Dialog
      title={task ? 'Изменить задачу' : 'Новая задача'}
      close={close}
      busy={action.pending}
      closing={closing}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const data = Object.fromEntries(Array.from(form.entries(), ([k, v]) => [k, v || null]))
          void action.save<string>(
            path + '/tasks' + (task ? '/' + task.id : ''),
            task ? 'PUT' : 'POST',
            {
              ...data,
              relatedIds: related.map((t) => t.id),
              version: task?.version,
            },
            (id) => done(task?.id ?? id),
          )
        }}
      >
        <label>
          Название
          <input name="title" defaultValue={task?.title} maxLength={220} required />
        </label>
        <div className="tc-grid">
          <label>
            Код
            <input name="code" defaultValue={task?.code} required maxLength={40} />
          </label>
          <label>
            Отдел
            <select name="departmentId" value={dept} onChange={(e) => set(e.target.value)} required>
              <option value="">Выберите отдел</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Описание
          <textarea name="description" defaultValue={task?.description ?? ''} maxLength={4000} />
        </label>
        <div className="tc-grid">
          <label>
            Начало
            <input type="date" name="plannedStart" defaultValue={task?.plannedStart ?? ''} />
          </label>
          <label>
            Срок
            <input type="date" required name="plannedEnd" defaultValue={task?.plannedEnd} />
          </label>
        </div>
        <label>
          Место работ
          <input name="location" maxLength={180} defaultValue={task?.location ?? ''} />
        </label>
        {dept && (
          <label>
            Исполнитель
            <select
              key={dept}
              name="assigneeMemberId"
              defaultValue={dept === task?.departmentId ? (task.assigneeMemberId ?? '') : ''}
            >
              <option value="">Не назначен</option>
              {tree.members
                .filter(
                  (member) =>
                    member.departmentId === dept &&
                    (member.id === task?.assigneeMemberId ||
                      (actor?.role === 'PROJECT_MANAGER'
                        ? ['FOREMAN', 'DEPARTMENT_HEAD'].includes(member.role)
                        : tree.admin ||
                          (actor?.role === 'DEPARTMENT_HEAD'
                            ? member.role === 'DEPARTMENT_MEMBER' || member.id === actor.id
                            : ['BRIGADIER', 'WORKER'].includes(member.role) &&
                              (member.supervisorMemberId === tree.memberId ||
                                people.get(member.supervisorMemberId ?? '')?.supervisorMemberId ===
                                  tree.memberId)))),
                )
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        {!task && (
          <>
            <RelatedSearch
              omit={related.map((t) => t.id)}
              choose={(t) => select([...related, t])}
            />
            {related.map((t) => (
              <Button
                secondary
                key={t.id}
                onClick={() => select(related.filter((r) => r.id !== t.id))}
              >
                <TaskCode code={t.code} /> · Убрать
              </Button>
            ))}
          </>
        )}
        <Submit state={action} label={task ? 'Сохранить' : 'Создать задачу'} />
      </form>
    </Dialog>
  )
}
