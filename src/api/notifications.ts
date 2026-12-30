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

export type NotificationFeed = { items: NotificationDto[]; total: number; unread: number }

export async function getNotifications(page = 0, signal?: AbortSignal): Promise<NotificationFeed> {
  const data = await api<NotificationFeed>('/api/v1/notifications?page=' + page, signal)
  if (
    !data || !Number.isInteger(data.total) || !Number.isInteger(data.unread) ||
    !Array.isArray(data.items) ||
    !data.items.every(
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
