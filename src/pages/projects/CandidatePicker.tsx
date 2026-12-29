import { usePagedResource } from '../../hooks/usePagedResource'
import { useState } from 'react'
import { useDebounce, projectsPath } from '../../hooks/useWorkspace'
import { query, type Person, type PageResult } from '../../api/workspace'
import { LoadMore, Load } from '../../components/projects/Workspace'
import { Button } from '../../components/ui/Button'

export function CandidatePicker({
  path,
  selected,
  pick,
  replace = false,
}: {
  path?: string
  selected: Person | null
  pick: (p: Person | null) => void
  replace?: boolean
}) {
  const [q, set] = useState('')
  const value = useDebounce(q)
  const list = usePagedResource<PageResult<Person | { person: Person; assigned: boolean }>>(
    selected || q !== value
      ? null
      : (path || projectsPath) + '/candidates' + query({ q: value }),
  )
  if (selected)
    return (
      <div className="tc-row">
        <strong>{selected.name}</strong>
        <Button secondary onClick={() => pick(null)}>
          Изменить
        </Button>
      </div>
    )
  return (
    <div className="tc-stack">
      <label>
        Поиск по имени или почте
        <input
          type="search"
          value={q}
          maxLength={255}
          onChange={(e) => {
            set(e.target.value)

          }}
        />
      </label>
      <Load state={list} />
      {list.data?.items.length === 0 && <p>Никого не нашли</p>}
      <div className="tc-results">
        {list.data?.items.map((item) => {
          const p = 'person' in item ? item.person : item
          const disabled = 'assigned' in item && item.assigned && !replace
          return (
            <button type="button" key={p.id} disabled={disabled} onClick={() => pick(p)}>
              {p.name} {disabled && '· В проекте'}
              <small>{p.email}</small>
            </button>
          )
        })}
      </div>
      <LoadMore {...list} />
    </div>
  )
}
