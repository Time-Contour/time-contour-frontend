import { apiRequest } from './client'

export type ProjectRole =
  | 'PROJECT_MANAGER'
  | 'FOREMAN'
  | 'BRIGADIER'
  | 'DEPARTMENT_HEAD'
  | 'DEPARTMENT_MEMBER'

export type WorkStatus = 'PLANNED' | 'READY' | 'IN_PROGRESS' | 'BLOCKED' | 'ON_REVIEW' | 'ACCEPTED'
export type DepartmentTaskStatus = 'OPEN' | 'IN_PROGRESS' | 'BLOCKED' | 'IN_REVIEW' | 'COMPLETED'
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'INSUFFICIENT_DATA'

export type ProjectView = {
  id: string
  code: string
  name: string
  location: string | null
  planStartDate: string
  planEndDate: string
  role: ProjectRole
}

export type WorkView = {
  id: string
  code: string
  title: string
  location: string | null
  unit: string
  plannedVolume: number
  completedVolume: number
  progressPercent: number
  planStartDate: string
  planEndDate: string
  forecastEndDate: string | null
  delayWorkingDays: number
  averageDailyOutput: number
  requiredDailyOutput: number
  status: WorkStatus
  riskLevel: RiskLevel
  readiness: string
  crewName: string | null
  crewConflict: boolean
  riskReasons: string[]
}

export type DepartmentTaskView = {
  id: string
  departmentId: string
  departmentName: string
  title: string
  description: string | null
  dueDate: string
  expectedReadyDate: string | null
  status: DepartmentTaskStatus
  assigneeUserId: string | null
  blockerReason: string | null
  linkedWorkCodes: string[]
}

export type OverviewView = {
  project: ProjectView
  totalWorks: number
  activeWorks: number
  worksAtRisk: number
  blockedDepartmentTasks: number
  forecastEndDate: string | null
  projectedDelayWorkingDays: number
  criticalWorks: WorkView[]
  urgentTasks: DepartmentTaskView[]
  progress: { week: string; completedVolume: number }[]
}

export type ReportView = {
  id: string
  workCode: string
  workTitle: string
  reportDate: string
  completedVolume: number
  workerCount: number
  downtimeHours: number
  downtimeReason: string | null
  comment: string | null
  authorUserId: string
  createdAt: string
}

export type WorkDetailView = {
  work: WorkView
  reports: ReportView[]
  predecessorWorks: string[]
  successorWorks: string[]
  linkedTasks: DepartmentTaskView[]
}

export type DepartmentView = { id: string; code: string; name: string }

export type RiskAnalysisView = {
  work: WorkView
  summary: string
  causes: string[]
  recommendedActions: {
    title: string
    reason: string
    responsibleRole: ProjectRole
    dueInDays: number
  }[]
  source: 'LOCAL_MOCK' | 'DEEPSEEK' | 'RULES_FALLBACK' | string
  analyzedAt: string
}

export type ReportsView = {
  reportCount: number
  completedVolume: number
  downtimeHours: number
  reportedWorkCount: number
  latestReports: ReportView[]
  weeklyProgress: { week: string; completedVolume: number }[]
}

export type WorkCreatePayload = {
  code: string
  title: string
  description?: string
  location?: string
  unit: string
  plannedVolume: number
  planStartDate: string
  planEndDate: string
  responsibleUserId?: string
  brigadierUserId?: string
  crewName?: string
}

export type WorkReportPayload = {
  reportDate: string
  completedVolume: number
  workerCount: number
  downtimeHours: number
  downtimeReason?: string
  comment?: string
}

export type DepartmentTaskCreatePayload = {
  departmentId: string
  title: string
  description?: string
  dueDate: string
  expectedReadyDate?: string
  assigneeUserId?: string
  workIds: string[]
}

export type DepartmentTaskUpdatePayload = {
  status: DepartmentTaskStatus
  expectedReadyDate?: string
  blockerReason?: string
}

export type RiskDecisionPayload = {
  decision: string
  action: string
  responsibleUserId?: string
  followUpDate?: string
}

const pending = new Map<string, Promise<unknown>>()
let projectsPromise: Promise<ProjectView[]> | null = null

function dedupe<T>(key: string, load: () => Promise<T>): Promise<T> {
  const existing = pending.get(key)
  if (existing) return existing as Promise<T>
  const promise = load().finally(() => pending.delete(key))
  pending.set(key, promise)
  return promise
}

export function getProjects(force = false): Promise<ProjectView[]> {
  if (!force && projectsPromise) return projectsPromise
  projectsPromise = apiRequest<ProjectView[]>('/api/v1/projects').catch((error) => {
    projectsPromise = null
    throw error
  })
  return projectsPromise
}

export function getOverview(projectId: string) {
  return dedupe(`overview:${projectId}`, () =>
    apiRequest<OverviewView>(`/api/v1/projects/${projectId}/overview`),
  )
}

export function getDepartments(projectId: string) {
  return dedupe(`departments:${projectId}`, () =>
    apiRequest<DepartmentView[]>(`/api/v1/projects/${projectId}/departments`),
  )
}

export function getWorks(projectId: string) {
  return dedupe(`works:${projectId}`, () =>
    apiRequest<WorkView[]>(`/api/v1/projects/${projectId}/works`),
  )
}

export function getWork(projectId: string, workId: string) {
  return dedupe(`work:${projectId}:${workId}`, () =>
    apiRequest<WorkDetailView>(`/api/v1/projects/${projectId}/works/${workId}`),
  )
}

export function getDepartmentTasks(projectId: string) {
  return dedupe(`tasks:${projectId}`, () =>
    apiRequest<DepartmentTaskView[]>(`/api/v1/projects/${projectId}/department-tasks`),
  )
}

export function getRisks(projectId: string) {
  return dedupe(`risks:${projectId}`, () =>
    apiRequest<WorkView[]>(`/api/v1/projects/${projectId}/risks`),
  )
}

export function getReports(projectId: string) {
  return dedupe(`reports:${projectId}`, () =>
    apiRequest<ReportsView>(`/api/v1/projects/${projectId}/reports`),
  )
}

function invalidateProjectRequests(projectId: string) {
  for (const key of pending.keys()) {
    if (key.endsWith(projectId) || key.includes(`:${projectId}:`)) pending.delete(key)
  }
}

export async function createWork(projectId: string, payload: WorkCreatePayload) {
  const result = await apiRequest<WorkView>(`/api/v1/projects/${projectId}/works`, {
    method: 'POST',
    body: payload,
  })
  invalidateProjectRequests(projectId)
  return result
}

export async function addWorkReport(projectId: string, workId: string, payload: WorkReportPayload) {
  const result = await apiRequest<ReportView>(`/api/v1/projects/${projectId}/works/${workId}/reports`, {
    method: 'POST',
    body: payload,
  })
  invalidateProjectRequests(projectId)
  return result
}

export async function submitWorkForReview(projectId: string, workId: string) {
  await apiRequest<void>(`/api/v1/projects/${projectId}/works/${workId}/submit-review`, { method: 'POST' })
  invalidateProjectRequests(projectId)
}

export async function acceptWork(projectId: string, workId: string) {
  await apiRequest<void>(`/api/v1/projects/${projectId}/works/${workId}/accept`, { method: 'POST' })
  invalidateProjectRequests(projectId)
}

export async function returnWork(projectId: string, workId: string, comment: string) {
  await apiRequest<void>(`/api/v1/projects/${projectId}/works/${workId}/return`, {
    method: 'POST',
    body: { comment },
  })
  invalidateProjectRequests(projectId)
}

export async function createDepartmentTask(projectId: string, payload: DepartmentTaskCreatePayload) {
  const result = await apiRequest<DepartmentTaskView>(`/api/v1/projects/${projectId}/department-tasks`, {
    method: 'POST',
    body: payload,
  })
  invalidateProjectRequests(projectId)
  return result
}

export async function updateDepartmentTask(
  projectId: string,
  taskId: string,
  payload: DepartmentTaskUpdatePayload,
) {
  const result = await apiRequest<DepartmentTaskView>(
    `/api/v1/projects/${projectId}/department-tasks/${taskId}`,
    { method: 'PATCH', body: payload },
  )
  invalidateProjectRequests(projectId)
  return result
}

export async function analyzeRisk(projectId: string, workId: string) {
  return apiRequest<RiskAnalysisView>(
    `/api/v1/projects/${projectId}/risks/${workId}/analysis`,
    { method: 'POST' },
  )
}

export async function createRiskDecision(
  projectId: string,
  workId: string,
  payload: RiskDecisionPayload,
) {
  const result = await apiRequest(
    `/api/v1/projects/${projectId}/risks/${workId}/decisions`,
    { method: 'POST', body: payload },
  )
  invalidateProjectRequests(projectId)
  return result
}
