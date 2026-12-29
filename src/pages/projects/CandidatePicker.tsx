import { Check, ChevronRight, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePagedResource } from '../../hooks/usePagedResource'
import { useDebounce, projectsPath } from '../../hooks/useWorkspace'
import { query, type Person, type PageResult } from '../../api/workspace'
import { LoadMore, Load } from '../../components/projects/Workspace'
import { Button } from '../../components/ui/Button'

function CandidateIdentity({ person, status }: { person: Person; status?: string }) {
  const initials = person.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  return (
    <>
      <span aria-hidden className="candidate-avatar">
        {initials || '—'}
      </span>
      <span className="candidate-identity">
        <span className="candidate-name">
          <strong>{person.name}</strong>
          {status && <span className="candidate-badge">{status}</span>}
        </span>
        <span className="candidate-email">{person.email}</span>
      </span>
    </>
  )
}

export function CandidatePicker({
  path,
  selected,
  pick,
  replace = false,
  managerId,
}: {
  path?: string
  selected: Person | null
  pick: (p: Person | null) => void
  replace?: boolean
  managerId?: string
}) {
  const [q, set] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>()
  const value = useDebounce(q)
  const list = usePagedResource<PageResult<Person | { person: Person; assigned: boolean }>>(
    selected || q !== value ? null : (path || projectsPath) + '/candidates' + query({ q: value }),
  )
  const resultsRef = useRef<HTMLDivElement>(null)
  const previousCount = useRef(0)
  const itemCount = list.data?.items.length ?? 0

  useEffect(() => {
    const previous = previousCount.current
    previousCount.current = itemCount
    const results = resultsRef.current
    if (!results || previous === 0 || itemCount <= previous) return
    const next = results.children.item(previous)
    if (!next) return
    const bounds = results.getBoundingClientRect()
    const row = next.getBoundingClientRect()
    if (row.bottom > bounds.bottom) {
      results.scrollTo({
        top: results.scrollTop + row.top - bounds.top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      })
    }
  }, [itemCount])

  if (selected)
    return (
      <div className="candidate-selected">
        <div className="candidate-row">
          <CandidateIdentity person={selected} status={selectedStatus} />
          <Check size={19} aria-hidden className="candidate-check" />
        </div>
        <Button secondary onClick={() => pick(null)}>
          Изменить
        </Button>
      </div>
    )
  return (
    <div className="candidate-picker">
      <label>
        Поиск по имени или почте
        <span className="candidate-search">
          <Search size={18} aria-hidden />
          <input type="search" value={q} maxLength={255} onChange={(e) => set(e.target.value)} />
        </span>
      </label>
      <Load state={list} />
      {q !== value && (
        <p className="candidate-empty" role="status">
          Поиск…
        </p>
      )}
      {list.data?.items.length === 0 && (
        <p className="candidate-empty" role="status">
          Никого не нашли
        </p>
      )}
      {!!list.data?.items.length && (
        <div
          ref={resultsRef}
          className="candidate-results"
          role="group"
          aria-label="Результаты поиска"
          aria-busy={list.loading}
        >
          {list.data.items.map((item) => {
            const person = 'person' in item ? item.person : item
            const assigned = 'assigned' in item && item.assigned
            const currentManager = replace && person.id === managerId
            const disabled = currentManager || (assigned && !replace)
            const status = currentManager
              ? 'Текущий руководитель'
              : assigned
                ? 'В проекте'
                : undefined
            return (
              <button
                type="button"
                key={person.id}
                className="candidate-row tc-page-item"
                disabled={disabled}
                onClick={() => {
                  setSelectedStatus(status)
                  pick(person)
                }}
              >
                <CandidateIdentity person={person} status={status} />
                {!disabled && <ChevronRight className="candidate-arrow" size={18} aria-hidden />}
              </button>
            )
          })}
        </div>
      )}
      <LoadMore {...list} />
    </div>
  )
}
