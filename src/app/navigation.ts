export const navigation = [
  { path: '/home', label: 'Обзор', icon: 'home' },
  { path: '/works', label: 'Работы', icon: 'works' },
  { path: '/departments', label: 'Задачи отделов', icon: 'users' },
  { path: '/risks', label: 'Риски', icon: 'risk' },
  { path: '/reports', label: 'Отчёты', icon: 'chart' },
  { path: '/assistant', label: 'AI-ассистент', icon: 'sparkles' },
] as const

export function pageTitle(pathname: string): string {
  if (pathname === '/profile') return 'Личный кабинет'
  if (pathname.startsWith('/works/')) return 'Карточка работы'
  return navigation.find((item) => item.path === pathname)?.label || 'Страница не найдена'
}
