import { useState } from 'react'
import type { FormEvent } from 'react'
import { login, register } from '../../auth/session'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Logo } from '../../components/brand/Logo'
import { Timeline } from '../../components/illustrations/Timeline'
export function LoginPage({ error }: { error: string | null }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState<string | null>(null)
  async function go(createAccount = false, email?: string) {
    setBusy(true)
    setMessage(null)
    try {
      if (createAccount) await register()
      else await login(email)
    } catch {
      setMessage('Не удалось открыть вход. Проверьте доступность Keycloak и попробуйте ещё раз.')
      setBusy(false)
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void go(false, new FormData(event.currentTarget).get('email')?.toString())
  }
  return (
    <main className="auth-page">
      <section className="auth-story">
        <a href="/login" aria-label="Контур сроков — вход">
          <Logo light />
        </a>
        <div className="auth-story-content">
          <h1>
            Сроки
            <br />
            под контролем.
            <br />
            <span>
              Команда
              <br />в ритме.
            </span>
          </h1>
          <p>
            Одно пространство для работ,
            <br />
            команды и важных решений.
          </p>
          <Timeline />
        </div>
        <div className="auth-story-footer">
          <span>Система управления сроками</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </section>
      <section className="auth-form-side">
        <div className="mobile-brand">
          <Logo />
        </div>
        <div className="auth-form-wrap">
          <h2>С возвращением</h2>
          <p className="muted auth-intro">
            Войдите в рабочее пространство.
            <br />
            Всё важное уже здесь.
          </p>
          {(error || message) && (
            <div className="notice notice-error" role="alert">
              <Icon name="info" />
              {message || error}
            </div>
          )}
          <form onSubmit={submit}>
            <label className="field">
              Электронная почта
              <span className="input-icon">
                <Icon name="mail" />
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="name@company.ru"
                  maxLength={254}
                />
              </span>
            </label>
            <p className="field-hint">Пароль вы введёте на защищённой странице входа.</p>
            <Button type="submit" disabled={busy}>
              {busy ? 'Открываем вход…' : 'Войти'}
              <Icon name="arrow" size={18} />
            </Button>
          </form>
          <div className="auth-register">
            <span className="muted">Ещё нет аккаунта?</span>
            <button className="text-button" onClick={() => void go(true)} disabled={busy}>
              Зарегистрироваться
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>
        <p className="auth-bottom">© {new Date().getFullYear()} Контур сроков</p>
      </section>
    </main>
  )
}
