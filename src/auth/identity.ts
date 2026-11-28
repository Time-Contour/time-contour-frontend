import type { Identity } from './session'
export function fullName(user: Identity): string {
  return (
    [user.given_name, user.family_name].filter(Boolean).join(' ') ||
    user.name ||
    user.preferred_username ||
    'Участник команды'
  )
}
export function initials(user: Identity): string {
  return fullName(user)
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}
export function roleName(user: Identity): string {
  return user.realm_access?.roles.includes('ADMIN') ? 'Администратор' : 'Участник команды'
}
