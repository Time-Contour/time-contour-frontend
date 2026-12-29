import { useState } from 'react'
import { query, type Task, type Feed, type Tree } from '../../api/workspace'
import { useProjectPath, useResource, useDebounce, useMutation } from '../../hooks/useWorkspace'
import { Dialog, Load, Submit, Pager } from '../../components/projects/Workspace'
import { TaskCode } from '../../components/projects/TaskList'
import { Button } from '../../components/ui/Button'

export function RelatedSearch({
  omit = [],
  choose,
}: {
  omit?: string[]
  choose: (task: Task) => void
}) {
  const path = useProjectPath()
  const [q, set] = useState('')
  const [page, move] = useState(0)
  const [opened, open] = useState(false)
  const stable = useDebounce(q)
  const list = useResource<Feed>(
    opened && stable === q ? path + '/tasks' + query({ q, page }) : null,
  )
  const options = list.data?.items.filter((t) => !omit.includes(t.id))
  return (
    <details onToggle={(e) => open(e.currentTarget.open)}>
      <summary>Связать с задачей</summary>
      <input
        aria-label="Найти задачу"
        type="search"
        value={q}
        placeholder="Код или название"
        onChange={(e) => {
          set(e.target.value)
          move(0)
        }}
      />
      <Load state={list} />
      <div className="tc-results">
        {options?.map((t) => (
          <button type="button" key={t.id} onClick={() => choose(t)}>
            <TaskCode code={t.code} /> · {t.title}
          </button>
        ))}
      </div>
      {options?.length === 0 && <small>Нет доступных задач на странице</small>}
      <Pager page={page} move={move} more={(page + 1) * 20 < (list.data?.total ?? 0)} />
    </details>
  )
}
export function TaskEditor({
  task,
  tree,
  allowed,
  close,
  done,
}: {
  task?: Task
  tree: Tree
  allowed: string[]
  close: () => void
  done: (id: string) => void
}) {
  const path = useProjectPath()
  const action = useMutation()
  const [dept, set] = useState(task?.departmentId ?? '')
  const [related, select] = useState<Task[]>([])
  const people = new Map(tree.members.map((m) => [m.id, m]))
  const construction = tree.departments.find((d) => d.id === dept)?.kind === 'CONSTRUCTION'
  const departments = tree.departments.filter(
    (d) =>
      allowed.includes(d.id) &&
      (!task || (d.kind === 'CONSTRUCTION') === (task.plannedVolume !== null)),
  )
  return (
    <Dialog title={task ? 'Изменить задачу' : 'Новая задача'} close={close} busy={action.pending}>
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
              plannedVolume: construction ? Number(data.plannedVolume) : null,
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
            <input
              type="date"
              name="plannedStart"
              required={construction}
              defaultValue={task?.plannedStart ?? ''}
            />
          </label>
          <label>
            Срок
            <input type="date" required name="plannedEnd" defaultValue={task?.plannedEnd} />
          </label>
        </div>
        <label>
          Ожидаемая готовность
          <input
            type="date"
            name="expectedCompletionDate"
            defaultValue={task?.expectedCompletionDate ?? ''}
          />
        </label>
        {construction && (
          <>
            <div className="tc-grid">
              <label>
                Объём
                <input
                  name="plannedVolume"
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  defaultValue={task?.plannedVolume ?? ''}
                />
              </label>
              <label>
                Единица
                <input
                  name="unit"
                  placeholder="м²"
                  required
                  maxLength={24}
                  defaultValue={task?.unit ?? ''}
                />
              </label>
            </div>
            <label>
              Место работ
              <input name="location" maxLength={180} defaultValue={task?.location ?? ''} />
            </label>
          </>
        )}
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
                  (m) =>
                    m.departmentId === dept &&
                    (tree.manageDepartments ||
                      (m.id === tree.memberId && m.role !== 'FOREMAN') ||
                      m.supervisorMemberId === tree.memberId ||
                      people.get(m.supervisorMemberId ?? '')?.supervisorMemberId === tree.memberId),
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
