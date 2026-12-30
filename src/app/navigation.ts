export const navigation = [
  { path: '/home', label: 'Обзор', icon: 'home' },
  { path: '/tasks', label: 'Задачи', icon: 'works' },
  { path: '/risks', label: 'AI-риски', icon: 'risk' },
  { path: '/reports', label: 'Отчёты', icon: 'file-text' },
  { path: '/organization', label: 'Структура проекта', icon: 'users' },
  { path: '/assistant', label: 'AI-ассистент', icon: 'sparkles' },
] as const

export function pageTitle(pathname: string): string {
  if (pathname === '/profile') return 'Личный кабинет'
  if (pathname.startsWith('/tasks/')) return 'Карточка задачи'
  return navigation.find((item) => item.path === pathname)?.label || 'Страница не найдена'
}
