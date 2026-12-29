import { useRef, useEffect, useState, type ReactNode } from 'react'
import { Button } from '../ui/Button'
import { LoadMoreButton } from '../ui/LoadMoreButton'
import { NoProject } from './NoProject'
import { useAppLayout } from '../../layouts/useAppLayout'

export function Workspace({ children }: { children: ReactNode }) {
  const { selectedProject, projectLoading } = useAppLayout()
  return (
    <div className="tc">
      {selectedProject ? (
        children
      ) : projectLoading ? (
        <p role="status">Загружаем проекты…</p>
      ) : (
        <NoProject />
      )}
    </div>
  )
}
export function Load({
  state,
}: {
  state: {
    error?: string
    loading: boolean
    reload: () => void
    retry?: () => void
    data?: unknown
  }
}) {
  if (state.error)
    return (
      <div role="alert" className="tc-error">
        {state.error}{' '}
        <Button secondary onClick={state.retry ?? state.reload}>
          Повторить
        </Button>
      </div>
    )
  return state.loading && state.data === undefined ? (
    <p role="status" className="muted">
      Загрузка…
    </p>
  ) : null
}
export function Dialog({
  title,
  children,
  close,
  busy = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])
  return (
    <dialog
      className="tc tc-modal"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <div className="tc-row">
        <h2>{title}</h2>
        <button className="icon-button" disabled={busy} onClick={close} aria-label="Закрыть">
          ×
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function LoadMore({
  more,
  loading,
  loadMore,
}: {
  more: boolean
  loading?: boolean
  loadMore: () => void
}) {
  return more ? (
    <div className="tc-load-more">
      <LoadMoreButton loading={loading} onClick={loadMore} />
    </div>
  ) : null
}
/** Reveals children of a loaded graph without truncating its relationships. */
export function ExpandableList({ items, pageSize }: { items: ReactNode[]; pageSize: number }) {
  const [pages, setPages] = useState(1)
  const count = pages * pageSize
  return (
    <>
      {items.slice(0, count)}
      <LoadMore more={items.length > count} loadMore={() => setPages((value) => value + 1)} />
    </>
  )
}
export function Submit({
  state,
  label = 'Сохранить',
  disabled = false,
}: {
  state: { pending: boolean; error: string }
  label?: string
  disabled?: boolean
}) {
  return (
    <>
      {state.error && (
        <p role="alert" className="tc-error">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={state.pending || disabled}>
        {state.pending ? 'Сохранение…' : label}
      </Button>
    </>
  )
}
