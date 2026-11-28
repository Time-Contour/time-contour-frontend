import { Logo } from '../brand/Logo'
export function LoadingScreen() {
  return (
    <main className="loading-screen">
      <Logo />
      <span className="loader" />
      <p role="status">Открываем рабочее пространство…</p>
    </main>
  )
}
