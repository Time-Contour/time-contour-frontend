import { api, apiRequest } from './client'

export type NotificationDto = {
  id: string
  message: string
  createdAt: string
  read: boolean
  kind?: 'info' | 'success' | 'error'
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await apiRequest<void>(`/api/v1/notifications/${encodeURIComponent(notificationId)}/read`, { method: 'PATCH' })
}

export async function getNotifications(signal?: AbortSignal): Promise<NotificationDto[]> {
  const data = await api<unknown>('/api/v1/notifications', signal)
  if (
    !Array.isArray(data) ||
    !data.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.message === 'string' &&
        typeof item.createdAt === 'string' &&
        Number.isFinite(Date.parse(item.createdAt)) &&
        typeof item.read === 'boolean' &&
        (item.kind === undefined || ['info', 'success', 'error'].includes(item.kind)),
    )
  ) {
    throw new Error('Некорректный ответ сервера уведомлений.')
  }
  return data
}
