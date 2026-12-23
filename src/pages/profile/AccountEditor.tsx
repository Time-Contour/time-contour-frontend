import { useRef, useEffect, useState } from 'react'
import type { AccountAction, AuthResponse } from '../../auth/session'
import { replaceAccessToken } from '../../auth/session'
import { apiRequest } from '../../api/client'
import type { UserProfile } from '../../api/users'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
type Props = {
  action: AccountAction | null
  user: UserProfile | null
  close: () => void
  saved: () => void
  failed: () => void
}
export function AccountEditor({ action, user, close, saved, failed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (action) dialog.current?.showModal()
    else dialog.current?.close()
  }, [action])
  const profile = action === 'UPDATE_PROFILE',
    password = action === 'UPDATE_PASSWORD'
  return (
    <dialog
      ref={dialog}
      className="account-editor"
      aria-labelledby="account-editor-title"
      onCancel={(event) => {
        if (pending) event.preventDefault()
      }}
      onClose={() => {
        setError('')
        close()
      }}
    >
      <div className="search-heading">
        <h2 id="account-editor-title">
          {profile ? 'Редактировать профиль' : password ? 'Изменить пароль' : 'Изменить почту'}
        </h2>
        <button className="icon-button" disabled={pending} aria-label="Закрыть" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <form
        key={action}
        onSubmit={async (event) => {
          event.preventDefault()
          if (pending) return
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
            close()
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
          ) : (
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
          )}
          {error && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? 'Сохранение…' : 'Сохранить'}
          </Button>
        </fieldset>
      </form>
    </dialog>
  )
}
