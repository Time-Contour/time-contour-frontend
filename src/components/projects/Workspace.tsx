import { useRef, useEffect, useState, type ReactNode } from 'react'
import { Button } from '../ui/Button'
import { LoadMoreButton } from '../ui/LoadMoreButton'
import { Icon } from '../ui/Icon'
import { NoProject } from './NoProject'
import { useAppLayout } from '../../layouts/useAppLayout'
import { DIALOG_EXIT_MS } from '../../hooks/usePresence'

export function Workspace({ children }: { children: ReactNode }) {
  const { selectedProject, projectLoading } = useAppLayout()
  return (
    <div className="tc">
      {selectedProject ? (
        children
      ) : projectLoading ? (
        <p role="status" className="load-state">
          <span className="spinner" aria-hidden="true" />
          Загружаем проекты…
        </p>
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
      <div role="alert" className="tc-error load-error">
        <Icon name="alert" size={17} />
        <span>{state.error}</span>
        <Button secondary onClick={state.retry ?? state.reload}>
          Повторить
        </Button>
      </div>
    )
  return state.loading && state.data === undefined ? (
    <p role="status" className="load-state">
      <span className="spinner" aria-hidden="true" />
      Загрузка…
    </p>
  ) : null
}

export function Dialog({
  title,
  children,
  close,
  busy = false,
  closing = false,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  busy?: boolean
  closing?: boolean
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(
      () => {
        if (ref.current?.open) ref.current.close()
      },
      Math.max(0, DIALOG_EXIT_MS - 30),
    )
    return () => window.clearTimeout(timer)
  }, [closing])

  const requestClose = () => {
    if (!busy && !closing) close()
  }

  return (
    <dialog
      className={`tc tc-modal${wide ? ' tc-modal-wide' : ''}`}
      ref={ref}
      aria-label={title}
      data-closing={closing ? 'true' : undefined}
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose()
      }}
    >
      <div className="tc-row tc-modal-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="icon-button"
          disabled={busy}
          onClick={requestClose}
          aria-label="Закрыть"
        >
          <Icon name="close" size={18} />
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

/** Раскрывает дочерние элементы загруженного графа без обрезки связей. */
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
    <Button type="submit" disabled={state.pending || disabled}>
      {state.pending ? 'Сохранение…' : label}
    </Button>
  )
}
