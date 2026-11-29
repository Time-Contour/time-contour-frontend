export const navigation = [
  { path: '/home', label: 'Главная', icon: 'home' },
  { path: '/works', label: 'Работы', icon: 'works' },
  { path: '/departments', label: 'Отделы', icon: 'users' },
  { path: '/risks', label: 'Риски', icon: 'risk' },
  { path: '/reports', label: 'Отчёты', icon: 'chart' },
] as const
export function pageTitle(pathname: string): string {
  return pathname === '/profile'
    ? 'Личный кабинет'
    : navigation.find((item) => item.path === pathname)?.label || 'Страница не найдена'
}
