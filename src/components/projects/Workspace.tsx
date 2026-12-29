import { useRef, useEffect, type ReactNode } from 'react'
import { Button } from '../ui/Button'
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
  state: { error?: string; loading: boolean; reload: () => void }
}) {
  if (state.error)
    return (
      <div role="alert" className="tc-error">
        {state.error}{' '}
        <Button secondary onClick={state.reload}>
          Повторить
        </Button>
      </div>
    )
  return state.loading ? (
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
export function Pager({
  page,
  move,
  more,
}: {
  page: number
  move: (n: number) => void
  more: boolean
}) {
  return !page && !more ? null : (
    <div className="tc-row">
      <Button secondary disabled={!page} onClick={() => move(page - 1)}>
        Назад
      </Button>
      <span>{page + 1}</span>
      <Button secondary disabled={!more} onClick={() => move(page + 1)}>
        Далее
      </Button>
    </div>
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
