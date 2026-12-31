import type { ProjectRole } from './construction'
export type PageResult<T> = { items: T[]; total: number }
export type Department = { id: string; code: string; name: string; kind: 'CONSTRUCTION' | 'OTHER' }
export type Person = { id: string; name: string; email: string }
export type Member = {
  id: string
  userId: string
  name: string
  role: ProjectRole
  departmentId: string | null
  supervisorMemberId: string | null
  editable: boolean
}
export type Tree = {
  members: Member[]
  departments: Department[]
  roles: ProjectRole[]
  manageDepartments: boolean
  admin: boolean
  memberId: string | null
  pageSize: number
}
export const statuses = {
  PLANNED: 'По плану',
  READY: 'Готова к началу',
  OPEN: 'Открыта',
  IN_PROGRESS: 'В работе',
  BLOCKED: 'Заблокирована',
  IN_REVIEW: 'На проверке',
  COMPLETED: 'Завершена',
  ON_REVIEW: 'На приёмке',
  ACCEPTED: 'Принята',
}
export const states = {
  PENDING: 'Ожидает анализа',
  PROCESSING: 'Идёт анализ',
  RETRY: 'Повторная проверка',
  FAILED: 'Ошибка анализа',
  ANALYZED: 'Проверено',
}
export type Task = {
  id: string
  code: string
  title: string
  description: string | null
  departmentId: string
  assigneeMemberId: string | null
  status: keyof typeof statuses
  plannedStart: string | null
  plannedEnd: string
  version: number
  location: string | null
  aiStatus: keyof typeof states
  aiAnalyzedAt: string | null
  actions: string[]
}
export type Feed = { items: Task[]; total: number; creatable: string[] }
export type Detail = { task: Task; related: Task[]; assignees: string[] }
export type Note = {
  id: string
  authorUserId: string
  text: string
  createdAt: string
  reportDate: string | null
  completedVolumeDelta: number | null
  workerCount: number | null
  downtimeHours: number | null
  downtimeReason: string | null
}
export const levels = { LOW: 'Низкая', MEDIUM: 'Средняя', HIGH: 'Высокая', CRITICAL: 'Критическая' }
export const riskStatuses = {
  OPEN: 'Открыт',
  ACKNOWLEDGED: 'Учтён',
  IN_PROGRESS: 'В работе',
  RESOLVED: 'Устранён',
}
export type Risk = {
  version: number
  id: string
  taskId: string
  category: string
  severity: keyof typeof levels
  title: string
  description: string
  evidence: string[]
  potentialConsequences: string
  recommendations: { title: string; responsibleRole: ProjectRole }[]
  relatedTasks: { causeTaskIds: string[]; affectedTaskIds: string[] }
  status: keyof typeof riskStatuses
  current: boolean
  lastDetectedAt: string
}
export type RiskFeed = {
  items: Risk[]
  total: number
  links: { id: string; code: string; title: string; readable: boolean }[]
  analysis: {
    blocked: number
    overdue: number
    analyzedAt: string | null
    states: Partial<Record<keyof typeof states, number>>
  }
  manage: boolean
  provider: string
}
export function date(value: string | null, timezone?: string) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    ...(value.includes('T')
      ? ({ timeStyle: 'short', timeZone: timezone } as const)
      : { timeZone: 'UTC' }),
  }).format(new Date(value))
}
export function query(data: Record<string, string | number | boolean | undefined>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(data))
    if (value !== undefined && value !== '') params.set(key, String(value))
  return '?' + params.toString()
}

/** Replaces legacy technical identifiers with names from the authorized response. */
export function readableRiskText(
  text: string,
  links: ReadonlyMap<string, { title: string; readable: boolean }>,
) {
  return text.replace(
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
    (id) => {
      const task = links.get(id.toLowerCase())
      return task?.readable ? '«' + task.title + '»' : 'связанная запись'
    },
  )
}

export type TaskStatusTotals = {
  total: number
  statuses: Partial<Record<keyof typeof statuses, number>>
}

export type RiskOverview = Pick<RiskFeed, 'total' | 'analysis'> & {
  severities: Partial<Record<keyof typeof levels, number>>
}
