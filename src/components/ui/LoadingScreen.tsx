import { Logo } from '../brand/Logo'
import { Loader } from './Loader'
export function LoadingScreen() {
  return (
    <main className="loading-screen">
      <Logo />
      <Loader label="Открываем рабочее пространство" />
      <p role="status">Открываем рабочее пространство…</p>
    </main>
  )
}
