import { useState } from 'react'
import { Plus, Search, UsersRound } from 'lucide-react'
import { useAppLayout } from '../../layouts/useAppLayout'
import { useProjectPath, useResource, useMutation } from '../../hooks/useWorkspace'
import { type Tree, type Department, type Member, type Person, query } from '../../api/workspace'
import { roleLabels, type ProjectRole } from '../../api/construction'
import {
  Workspace,
  Load,
  Dialog,
  Submit,
  ExpandableList,
} from '../../components/projects/Workspace'
import { Button } from '../../components/ui/Button'
import { CandidatePicker } from './CandidatePicker'
import { usePresence } from '../../hooks/usePresence'

type EditorProps = { close: () => void; done: () => void; closing?: boolean }
function UnitEditor({ unit, close, done, closing }: EditorProps & { unit?: Department }) {
  const action = useMutation()
  const url = useProjectPath() + '/departments' + (unit ? '/' + unit.id : '')
  return (
    <Dialog
      title={unit ? 'Изменить отдел' : 'Новый отдел'}
      close={close}
      busy={action.pending}
      closing={closing}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void action.save(
            url,
            unit ? 'PUT' : 'POST',
            Object.fromEntries(new FormData(e.currentTarget)),
            done,
          )
        }}
      >
        <label>
          Название
          <input name="name" required maxLength={160} defaultValue={unit?.name} />
        </label>
        <label>
          Код
          <input name="code" required maxLength={40} defaultValue={unit?.code} />
        </label>
        {unit ? (
          <input type="hidden" name="kind" value={unit.kind} />
        ) : (
          <label>
            Тип отдела
            <select name="kind">
              <option value="OTHER">Обычный</option>
              <option value="CONSTRUCTION">Строительный</option>
            </select>
          </label>
        )}
        <Submit state={action} />
        {unit && (
          <Button
            secondary
            disabled={action.pending}
            onClick={() => {
              if (confirm('Удалить отдел «' + unit.name + '»?'))
                void action.save(url, 'DELETE', undefined, done, 'Отдел удалён')
            }}
          >
            Удалить отдел
          </Button>
        )}
      </form>
    </Dialog>
  )
}
function MemberEditor({
  tree,
  target,
  replace,
  close,
  done,
  closing,
}: EditorProps & { tree: Tree; target?: Member; replace?: boolean }) {
  const path = useProjectPath()
  const { notify } = useAppLayout()
  const action = useMutation()
  const [person, pick] = useState<Person | null>(null)
  const [role, setRole] = useState<ProjectRole | ''>(
    target?.role ?? (replace ? 'PROJECT_MANAGER' : ''),
  )
  const [dept, setDept] = useState(target?.departmentId ?? '')
  const [supervisor, setSupervisor] = useState(target?.supervisorMemberId ?? '')
  const managed = !!role && role !== 'PROJECT_MANAGER'
  const bosses = useResource<string[]>(
    managed && dept ? path + '/supervisors' + query({ role, departmentId: dept }) : null,
  )
  const actor = tree.members.find((m) => m.id === tree.memberId)
  const departments = tree.departments.filter(
    (d) =>
      (tree.manageDepartments || actor?.departmentId === d.id) &&
      (d.kind === 'CONSTRUCTION') === ['FOREMAN', 'BRIGADIER', 'WORKER'].includes(role),
  )
  const hasManager = tree.members.some((m) => m.role === 'PROJECT_MANAGER')
  const roles = tree.roles.filter(
    (r) => r !== 'PROJECT_MANAGER' || !hasManager || target?.role === r,
  )
  const url = path + (replace ? '/manager' : '/members' + (target ? '/' + target.id : ''))
  return (
    <Dialog
      title={
        replace ? 'Сменить руководителя' : target ? 'Изменить назначение' : 'Добавить участника'
      }
      close={close}
      busy={action.pending}
      closing={closing}
      wide
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!target && !person) {
            notify('Сначала выберите участника.')
            return
          }
          if (!role) {
            notify('Выберите должность.')
            return
          }
          if (managed && !dept) {
            notify('Выберите отдел.')
            return
          }
          if (managed && !bosses.data?.includes(supervisor)) {
            notify('Выберите непосредственного руководителя.')
            return
          }
          if (
            replace &&
            !confirm(
              'Назначить ' + person?.name + '? Прежний руководитель потеряет членство в проекте.',
            )
          )
            return
          void action.save(
            url,
            target || replace ? 'PUT' : 'POST',
            {
              userId: target?.userId ?? person?.id,
              role,
              departmentId: dept || null,
              supervisorMemberId: supervisor || null,
            },
            done,
            'Состав проекта обновлён',
          )
        }}
      >
        {target ? (
          <strong>{target.name}</strong>
        ) : (
          <CandidatePicker
            path={path}
            replace={replace}
            managerId={tree.members.find((member) => member.role === 'PROJECT_MANAGER')?.userId}
            selected={person}
            pick={(p) => {
              pick(p)
              setRole(replace ? 'PROJECT_MANAGER' : '')
              setDept('')
              setSupervisor('')
            }}
          />
        )}
        {(person || target) && !replace && (
          <label>
            Должность
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as ProjectRole)
                setDept('')
                setSupervisor('')
              }}
            >
              <option value="">Выберите должность</option>
              {roles.map((r) => (
                <option value={r} key={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
          </label>
        )}
        {managed && (
          <>
            <label>
              Отдел
              <select
                value={dept}
                onChange={(e) => {
                  setDept(e.target.value)
                  setSupervisor('')
                }}
              >
                <option value="">Выберите отдел</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            {!departments.length && <p>Сначала нужен отдел подходящего типа.</p>}
            <Load state={bosses} />
            {bosses.data && (
              <label>
                Непосредственный руководитель
                <select value={supervisor} onChange={(e) => setSupervisor(e.target.value)}>
                  <option value="">Выберите руководителя</option>
                  {tree.members
                    .filter((m) => bosses.data?.includes(m.id) && m.id !== target?.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} · {roleLabels[m.role]}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {bosses.data?.length === 0 && <p>Сначала назначьте руководителя этой ветки.</p>}
          </>
        )}
        <Submit
          state={action}
          label={replace ? 'Сменить руководителя' : target ? 'Сохранить' : 'Добавить'}
        />
        {target && (
          <Button
            secondary
            disabled={action.pending}
            onClick={() => {
              if (confirm('Удалить ' + target.name + ' из проекта? Аккаунт сохранится.'))
                void action.save(url, 'DELETE', undefined, done, 'Участник удалён')
            }}
          >
            Удалить из проекта
          </Button>
        )}
      </form>
    </Dialog>
  )
}
type Editor =
  { kind: 'unit'; unit?: Department } | { kind: 'member'; member?: Member; replace?: boolean }
function Structure() {
  const path = useProjectPath()
  const resource = useResource<Tree>(path + '/organization')
  const { reloadProjects } = useAppLayout()
  const [editor, edit] = useState<Editor>()
  const editorPresence = usePresence(Boolean(editor))
  const [search, filter] = useState('')
  const [expanded, toggle] = useState(true)
  const tree = resource.data
  if (!tree) return <Load state={resource} />
  const pageSize = tree.pageSize
  function close() {
    edit(undefined)
  }
  function done() {
    close()
    resource.reload()
    void reloadProjects()
  }
  const text = search.trim().toLowerCase()
  const children = new Map<string, Member[]>()
  const byId = new Map(tree.members.map((m) => [m.id, m]))
  const groups = new Map<string, Member[]>()
  for (const m of tree.members) {
    const parent = m.supervisorMemberId && byId.get(m.supervisorMemberId)
    if (parent && parent.departmentId === m.departmentId) {
      if (!children.has(parent.id)) children.set(parent.id, [])
      children.get(parent.id)!.push(m)
    } else {
      const id = m.departmentId ?? ''
      if (!groups.has(id)) groups.set(id, [])
      groups.get(id)!.push(m)
    }
  }
  function branch(m: Member, show = false, depth = 0): React.ReactNode {
    if (depth > 4) return null
    const reports = children.get(m.id) ?? []
    const match =
      show || [m.name, m.email, roleLabels[m.role]].join(' ').toLowerCase().includes(text)
    const sub = reports.map((child) => branch(child, match, depth + 1)).filter(Boolean)
    if (!match && !sub.length) return null
    const card = (
      <div className="tc-person">
        <span className="avatar">
          {m.name
            .split(' ')
            .map((x) => x[0])
            .slice(0, 2)
            .join('')}
        </span>
        <div>
          <strong>{m.name}</strong>
          <small>
            {roleLabels[m.role]}
            {reports.length ? ' · В подчинении ' + reports.length : ''}
          </small>
          {m.email && <small className="tc-member-email">{m.email}</small>}
          {m.role !== 'PROJECT_MANAGER' && !m.supervisorMemberId && (
            <small className="tc-warning">Нет руководителя</small>
          )}
        </div>
      </div>
    )
    const controls = m.editable && (
      <Button
        secondary
        onClick={() =>
          edit(
            m.role === 'PROJECT_MANAGER'
              ? { kind: 'member', replace: true }
              : { kind: 'member', member: m },
          )
        }
      >
        {m.role === 'PROJECT_MANAGER' ? 'Сменить руководителя' : 'Изменить'}
      </Button>
    )
    return (
      <div key={m.id} className="tc-branch">
        {sub.length ? (
          <details className="tc-team-group" open={expanded || !!text}>
            <summary>{card}</summary>
            {controls}
            <ExpandableList items={sub} pageSize={pageSize} />
          </details>
        ) : (
          <div className="tc-row">
            {card}
            {controls}
          </div>
        )}
      </div>
    )
  }
  return (
    <div className="tc-stack organization-page">
      <div className="organization-toolbar">
        <label className="search-field organization-search">
          <Search size={17} aria-hidden />
          <input
            type="search"
            aria-label="Найти участника или отдел"
            placeholder="Поиск в команде"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        <div className="organization-toolbar-actions">
          {tree.manageDepartments && (
            <Button secondary onClick={() => edit({ kind: 'unit' })}>
              <Plus size={16} aria-hidden /> Новый отдел
            </Button>
          )}
          {!!tree.roles.length && (
            <Button onClick={() => edit({ kind: 'member' })}>
              <Plus size={16} aria-hidden /> Добавить участника
            </Button>
          )}
        </div>
      </div>
      <Load state={resource} />
      <div className="organization-summary">
        <span className="organization-count">
          <UsersRound size={16} aria-hidden /> Участников · {tree.members.length}
        </span>
        <Button secondary disabled={!!text} onClick={() => toggle(!expanded)}>
          {expanded ? 'Свернуть всё' : 'Раскрыть всё'}
        </Button>
      </div>
      <section className="panel tc-card org-tree">
        {groups.get('')?.map((m) => branch(m)) ?? <p>Руководитель проекта не назначен</p>}
        <ExpandableList
          key={text}
          pageSize={pageSize}
          items={tree.departments
            .map((d) => {
              const match = (d.name + ' ' + d.code).toLowerCase().includes(text)
              const items = (groups.get(d.id) ?? []).map((m) => branch(m, match)).filter(Boolean)
              if (!match && !items.length) return null
              return (
                <details key={d.id} open={expanded || !!text} className="tc-dept tc-team-group">
                  <summary>
                    {d.name}{' '}
                    <small>
                      {d.code} · {d.kind === 'CONSTRUCTION' ? 'Строительство' : 'Обеспечение'}
                    </small>
                  </summary>
                  {tree.manageDepartments && (
                    <Button secondary onClick={() => edit({ kind: 'unit', unit: d })}>
                      Изменить отдел
                    </Button>
                  )}
                  {items.length ? (
                    <ExpandableList items={items} pageSize={pageSize} />
                  ) : (
                    <p className="muted">В отделе пока нет сотрудников</p>
                  )}
                </details>
              )
            })
            .filter(Boolean)}
        />
        {!tree.departments.length && <p>В проекте пока нет отделов.</p>}
        {text && <p className="tc-no-result">Совпадений нет</p>}
      </section>
      {editorPresence.mounted && editor?.kind === 'unit' && (
        <UnitEditor unit={editor.unit} close={close} done={done} closing={editorPresence.closing} />
      )}
      {editorPresence.mounted && editor?.kind === 'member' && (
        <MemberEditor
          tree={tree}
          target={editor.member}
          replace={editor.replace}
          close={close}
          done={done}
          closing={editorPresence.closing}
        />
      )}
    </div>
  )
}
export function OrganizationPage() {
  return (
    <Workspace>
      <Structure />
    </Workspace>
  )
}
