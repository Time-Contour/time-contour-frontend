import { useRef, useState } from 'react'
import { deleteCurrentUser } from '../../api/users'
import { logout } from '../../auth/session'
import { Button } from '../../components/ui/Button'

export function DeleteAccount() {
  const dialog = useRef<HTMLDialogElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  return (
    <div className="delete-account">
      <div>
        <h3>Удаление аккаунта</h3>
        <p>Аккаунт будет удалён без возможности восстановления.</p>
      </div>
      <Button
        secondary
        className="button-danger"
        onClick={() => {
          setError('')
          dialog.current?.showModal()
          cancelButton.current?.focus()
        }}
      >
        Удалить аккаунт
      </Button>
      <dialog
        ref={dialog}
        className="account-editor delete-account-dialog"
        aria-labelledby="delete-account-title"
        aria-describedby="delete-account-description"
        onCancel={(event) => {
          if (submitting.current) event.preventDefault()
        }}
      >
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            if (submitting.current) return
            submitting.current = true
            setPending(true)
            setError('')
            try {
              await deleteCurrentUser()
              await logout()
            } catch (cause) {
              setError(
                cause instanceof Error
                  ? cause.message
                  : 'Не удалось удалить аккаунт. Попробуйте ещё раз.',
              )
            } finally {
              submitting.current = false
              setPending(false)
            }
          }}
        >
          <h2 id="delete-account-title">Удалить аккаунт?</h2>
          <p id="delete-account-description">
            Вы потеряете доступ к аккаунту. Отменить удаление и восстановить профиль не получится.
          </p>
          {error && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
          <div className="delete-account-actions">
            <button
              ref={cancelButton}
              type="button"
              className="button button-secondary"
              disabled={pending}
              onClick={() => dialog.current?.close()}
            >
              Отмена
            </button>
            <Button type="submit" className="button-danger" secondary disabled={pending}>
              {pending ? 'Удаляем аккаунт…' : 'Удалить навсегда'}
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  )
}
