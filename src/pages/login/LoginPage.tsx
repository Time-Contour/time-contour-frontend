import { useState } from 'react'
import { login, register } from '../../auth/session'
import { Logo } from '../../components/brand/Logo'
import { SiteFooter } from '../../components/brand/SiteFooter'
import { AmbientBackground } from '../../components/background/AmbientBackground'
import { ThemeToggle } from '../../components/ui/ThemeToggle'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
export function LoginPage({ error }: { error: string | null }) {
  const [signup, setSignup] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [visible, setVisible] = useState(false)
  return (
    <main className="auth-page">
      <AmbientBackground />
      <div className="auth-theme">
        <ThemeToggle />
      </div>
      <div className="auth-intro">
        <Logo />
        <h2>
          Каждому сроку —<br />
          <span>своё место.</span>
        </h2>
        <p>Ваше рабочее пространство для управления работами, командой и сроками.</p>
        <div className="auth-features">
          <span>
            <Icon name="works" size={18} />
            Работы
          </span>
          <span>
            <Icon name="users" size={18} />
            Команда
          </span>
          <span>
            <Icon name="calendar" size={18} />
            Сроки
          </span>
        </div>
      </div>
      <div className="auth-container">
        <Logo />
        <section className="panel auth-panel">
          <h1>{signup ? 'Создать аккаунт' : 'С возвращением'}</h1>
          <p className="muted">
            {signup ? 'Зарегистрируйтесь в рабочем пространстве.' : 'Войдите в Контур сроков.'}
          </p>
          <form
            onSubmit={async (event) => {
              event.preventDefault()
              if (pending) return
              const values = new FormData(event.currentTarget)
              const email = String(values.get('email')).trim()
              const password = String(values.get('password'))
              setPending(true)
              setMessage('')
              try {
                if (signup)
                  await register({
                    email,
                    password,
                    firstName: String(values.get('firstName')).trim(),
                    lastName: String(values.get('lastName')).trim(),
                  })
                else await login(email, password)
              } catch (cause) {
                setMessage(cause instanceof Error ? cause.message : 'Не удалось выполнить вход.')
              } finally {
                setPending(false)
              }
            }}
          >
            <fieldset disabled={pending}>
              {signup && (
                <div className="auth-names">
                  <label className="field">
                    Имя
                    <input name="firstName" autoComplete="given-name" required maxLength={100} />
                  </label>
                  <label className="field">
                    Фамилия
                    <input name="lastName" autoComplete="family-name" required maxLength={100} />
                  </label>
                </div>
              )}
              <label className="field">
                Электронная почта
                <input type="email" name="email" autoComplete="username" maxLength={255} required />
              </label>
              <label className="field">
                Пароль
                <span className="password-field">
                  <input
                    name="password"
                    type={visible ? 'text' : 'password'}
                    autoComplete={signup ? 'new-password' : 'current-password'}
                    minLength={signup ? 12 : undefined}
                    maxLength={72}
                    required
                  />
                  <button
                    type="button"
                    className="text-button"
                    aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? 'Скрыть' : 'Показать'}
                  </button>
                </span>
              </label>
              {signup && (
                <p className="field-hint">Минимум 12 символов, максимум 72 байта UTF-8.</p>
              )}
              {(message || error) && (
                <p className="notice notice-error" role="alert">
                  {message || error}
                </p>
              )}
              <Button type="submit" disabled={pending}>
                {pending ? 'Подождите…' : signup ? 'Зарегистрироваться' : 'Войти'}
                <Icon name="arrow" size={18} />
              </Button>
            </fieldset>
          </form>
          <p className="auth-alternative">
            {signup ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'}{' '}
            <button
              className="text-button"
              disabled={pending}
              onClick={() => {
                setSignup(!signup)
                setMessage('')
              }}
            >
              {signup ? 'Войти' : 'Зарегистрироваться'}
            </button>
          </p>
        </section>
      </div>
      <SiteFooter />
    </main>
  )
}
