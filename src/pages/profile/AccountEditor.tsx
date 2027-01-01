import { useRef, useEffect, useState } from 'react'
import type { AccountAction, AuthResponse } from '../../auth/session'
import { replaceAccessToken } from '../../auth/session'
import { apiRequest } from '../../api/client'
import type { UserProfile } from '../../api/users'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { DIALOG_EXIT_MS } from '../../hooks/usePresence'

type Props = {
  action: AccountAction | null
  user: UserProfile | null
  close: () => void
  saved: () => void
  failed: () => void
}

export function AccountEditor({ action, user, close, saved, failed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (action && !element.open) element.showModal()
    if (!action && element.open) element.close()
  }, [action])

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
      if (dialog.current?.open) dialog.current.close()
    },
    [],
  )

  const requestClose = () => {
    const element = dialog.current
    if (!element?.open || pending || closing) return
    setClosing(true)
    timer.current = window.setTimeout(() => {
      if (element.open) element.close()
      setClosing(false)
    }, DIALOG_EXIT_MS)
  }

  const profile = action === 'UPDATE_PROFILE'
  const password = action === 'UPDATE_PASSWORD'

  return (
    <dialog
      ref={dialog}
      className="account-editor"
      aria-labelledby="account-editor-title"
      data-closing={closing ? 'true' : undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) requestClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose()
      }}
      onClose={() => {
        if (timer.current) window.clearTimeout(timer.current)
        setClosing(false)
        setError('')
        close()
      }}
    >
      <div className="search-heading">
        <h2 id="account-editor-title">
          {profile ? 'Редактировать профиль' : password ? 'Изменить пароль' : 'Изменить почту'}
        </h2>
        <button
          type="button"
          className="icon-button"
          disabled={pending}
          aria-label="Закрыть"
          onClick={requestClose}
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      <form
        key={action ?? 'closed'}
        onSubmit={async (event) => {
          event.preventDefault()
          if (pending || !action) return
          const values = new FormData(event.currentTarget)
          setPending(true)
          setError('')
          try {
            if (profile)
              await apiRequest('/api/v1/users/me', {
                method: 'PATCH',
                body: {
                  firstName: String(values.get('firstName')).trim(),
                  lastName: String(values.get('lastName')).trim(),
                },
              })
            else if (password) {
              const result = await apiRequest<AuthResponse>('/api/v1/users/me/password', {
                method: 'PUT',
                body: {
                  currentPassword: String(values.get('currentPassword')),
                  newPassword: String(values.get('newPassword')),
                },
              })
              replaceAccessToken(result)
            } else
              await apiRequest('/api/v1/users/me/email', {
                method: 'PUT',
                body: {
                  email: String(values.get('email')).trim(),
                  currentPassword: String(values.get('currentPassword')),
                },
              })
            saved()
            requestClose()
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Не удалось сохранить изменения.')
            failed()
          } finally {
            setPending(false)
          }
        }}
      >
        <fieldset disabled={pending}>
          {profile ? (
            <>
              <label className="field">
                Имя
                <input
                  name="firstName"
                  autoComplete="given-name"
                  defaultValue={user?.firstName || ''}
                  required
                  maxLength={100}
                />
              </label>
              <label className="field">
                Фамилия
                <input
                  name="lastName"
                  autoComplete="family-name"
                  defaultValue={user?.lastName || ''}
                  required
                  maxLength={100}
                />
              </label>
            </>
          ) : action ? (
            <>
              {!password && (
                <label className="field">
                  Новая почта
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    defaultValue={user?.email || ''}
                    required
                    maxLength={255}
                  />
                </label>
              )}
              <label className="field">
                Текущий пароль
                <input
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={72}
                />
              </label>
              {password && (
                <label className="field">
                  Новый пароль
                  <input
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={72}
                  />
                  <span className="field-hint">Минимум 12 символов, максимум 72 байта UTF-8.</span>
                </label>
              )}
            </>
          ) : null}
          {error && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
          <div className="account-editor-actions">
            <Button type="submit" disabled={pending || !action}>
              {pending ? 'Сохранение…' : 'Сохранить'}
            </Button>
          </div>
        </fieldset>
      </form>
    </dialog>
  )
}
