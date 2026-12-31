import { StrictMode } from 'react'
// Development-only visual fixture. No requests reach the real backend or real browser storage.
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '../src/theme/ThemeProvider'
import App from '../src/app/App'
import { initAuth } from '../src/auth/session'
import '../src/styles/main.scss'

if (!import.meta.env.DEV) throw new Error('Visual fixtures are available only in development.')
const params = new URLSearchParams(location.search)
const values = new Map<string, string>()
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    clear: () => values.clear(),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() {
      return values.size
    },
  },
})
const theme = params.get('theme') === 'light' ? 'light' : 'dark'
localStorage.setItem('time-contour:theme', theme)
document.documentElement.dataset.theme = theme
const expiresAt = Math.floor(Date.now() / 1000) + 7200
const token = [
  btoa('{"alg":"fixture"}'),
  btoa(
    JSON.stringify({
      sub: '00000000-0000-4000-8000-000000000001',
      roles: ['USER'],
      exp: expiresAt,
    }),
  ),
  'fixture',
].join('.')
localStorage.setItem('time-contour:access-token', token)
let profile = {
  id: '00000000-0000-4000-8000-000000000001',
  firstName: params.has('long') ? 'Александр-Константин' : 'Иван',
  lastName: params.has('long') ? 'Константинопольский-Рождественский' : 'Мареев',
  email: params.has('long')
    ? 'alexander.konstantinopolsky@example.test'
    : 'ivan.mareev@example.test',
  createdAt: '2026-12-01T10:00:00Z',
}
const notificationItems = params.has('notificationPages')
  ? Array.from({ length: 5 }, (_, index) => ({
      id: 'example-notice-' + index,
      message: 'Уведомление ' + (index + 1),
      kind: 'info',
      createdAt: new Date().toISOString(),
      read: false,
    }))
  : params.has('notificationItems')
    ? [
        {
          id: 'example-notice',
          message: 'Пример уведомления с сервера',
          kind: 'info',
          createdAt: new Date().toISOString(),
          read: false,
        },
      ]
    : []
let notificationRequests = 0
let profileRequests = 0
window.fetch = async (input, options) => {
  const url = String(input)
  if (!url.startsWith('http://localhost:8080/api/'))
    throw new Error(`Unexpected fixture request: ${url}`)
  if (url.endsWith('/users/me') && (!options?.method || options.method === 'GET'))
    console.info('[fixture] GET profile', ++profileRequests)
  if (url.includes('/projects?'))
    return Response.json(
      params.has('dashboard')
        ? {
            items: [
              {
                id: 'preview-project',
                name: 'ЖК Северный',
                code: 'ZHK-SEVERNY',
                description: 'Строительство жилого комплекса',
                location: 'Москва',
                planStartDate: '2026-12-04',
                planEndDate: '2027-02-11',
                timezone: 'Europe/Moscow',
                role: 'PROJECT_MANAGER',
              },
            ],
            total: 1,
          }
        : { items: [], total: 0 },
    )
  if (url.endsWith('/tasks/summary'))
    return Response.json({
      total: 13,
      statuses: { COMPLETED: 5, IN_PROGRESS: 4, OPEN: 3, BLOCKED: 1 },
    })
  if (url.endsWith('/risks/summary'))
    return Response.json({
      total: 7,
      severities: { CRITICAL: 1, HIGH: 3, MEDIUM: 2, LOW: 1 },
      analysis: {
        blocked: 1,
        overdue: 2,
        analyzedAt: '2026-12-30T18:00:00Z',
        states: { ANALYZED: 10, FAILED: 1, PENDING: 2 },
      },
    })
  if (url.includes('/notifications?')) {
    console.info('[fixture] GET notifications', ++notificationRequests)
    if (params.has('notificationError'))
      return Response.json({ detail: 'Unavailable' }, { status: 503 })
    const page = Number(new URL(url).searchParams.get('page') || 0)
    return Response.json({
      items: notificationItems.slice(page * 2, page * 2 + 2),
      total: notificationItems.length,
      unread: notificationItems.filter((item) => !item.read).length,
    })
  }
  if (url.endsWith('/assistant/usage'))
    return Response.json({
      limit: 50,
      remaining: 49,
      resetsAt: new Date(expiresAt * 1000).toISOString(),
      riskUsesModel: false,
      contextMaxCharacters: 4000,
      maxMessageCharacters: 4000,
      maxMessages: 20,
    })
  if (url.endsWith('/assistant/chat'))
    return new Response(
      'event:token\ndata: {"text":"Демонстрационный ответ"}\n\nevent:done\ndata: {"text":"ok"}\n\n',
      {
        headers: { 'Content-Type': 'text/event-stream' },
      },
    )
  if (url.endsWith('/notifications/read')) {
    const { ids } = JSON.parse(String(options?.body))
    notificationItems
      .filter((item) => ids.includes(item.id))
      .forEach((item) => {
        item.read = true
      })
    return Response.json({ unread: notificationItems.filter((item) => !item.read).length })
  }
  if (url.endsWith('/read') && url.includes('/notifications/')) {
    const item = notificationItems.find((notice) => url.includes('/' + notice.id + '/'))
    if (item) item.read = true
    return new Response(null, { status: 204 })
  }
  if (params.has('error'))
    return Response.json(
      { detail: 'Не удалось загрузить профиль. Попробуйте ещё раз.' },
      { status: 503 },
    )
  if (url.endsWith('/users/me') && options?.method === 'DELETE') {
    console.info('[fixture] DELETE account')
    if (params.has('deleteError'))
      return Response.json({ detail: 'Не удалось удалить аккаунт.' }, { status: 409 })
    return new Response(null, { status: 204 })
  }
  if (options?.method === 'PATCH') profile = { ...profile, ...JSON.parse(String(options.body)) }
  if (url.endsWith('/password'))
    return Response.json({
      accessToken: token,
      tokenType: 'Bearer',
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    })
  if (url.endsWith('/email')) return new Response(null, { status: 204 })
  return Response.json(profile)
}
await initAuth()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <MemoryRouter initialEntries={[params.get('route') || '/profile']}>
        <App />
      </MemoryRouter>
      <div
        style={{
          position: 'fixed',
          bottom: 4,
          left: 12,
          zIndex: 100,
          fontSize: 10,
          color: 'var(--muted)',
        }}
      >
        Демонстрационные данные · проверка интерфейса
      </div>
    </ThemeProvider>
  </StrictMode>,
)
