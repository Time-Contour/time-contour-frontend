export const profileTabs = [
  { id: 'profile', name: 'Профиль', icon: 'user' },
  { id: 'security', name: 'Безопасность', icon: 'shield' },
  { id: 'preferences', name: 'Настройки', icon: 'settings' },
] as const
export type ProfileTab = (typeof profileTabs)[number]['id']
export function parseProfileTab(value: string | null): ProfileTab {
  return value === 'security' || value === 'preferences' ? value : 'profile'
}
