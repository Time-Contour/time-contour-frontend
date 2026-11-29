import { useEffect, useRef, useState } from 'react'
import { login } from '../../auth/session'
import { LoadingScreen } from '../../components/ui/LoadingScreen'

export function LoginPage({ error }: { error: string | null }) {
  const started = useRef(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (started.current || error) return

    started.current = true

    void login().catch(() => {
      setMessage('Не удалось открыть страницу входа.')
    })
  }, [error])

  if (error || message) {
    return (
      <main className="loading-screen">
        <p role="alert">{error || message}</p>

        <button onClick={() => window.location.reload()}>
          Повторить попытку
        </button>
      </main>
    )
  }

  return <LoadingScreen />
}