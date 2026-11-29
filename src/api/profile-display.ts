import type { UserProfile } from './users'

export function profileName(profile: UserProfile | null): string {
  return [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || 'Профиль пользователя'
}

export function profileInitials(profile: UserProfile | null): string {
  const names = [profile?.firstName, profile?.lastName].filter(
    (value): value is string => !!value?.trim(),
  )
  return names.length
    ? names
        .slice(0, 2)
        .map((value) => value.trim()[0])
        .join('')
        .toUpperCase()
    : '—'
}
