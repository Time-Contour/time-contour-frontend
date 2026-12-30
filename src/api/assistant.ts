import { getAccessToken, invalidateSession } from '../auth/session'
import { apiOrigin, HttpError } from './http'

export type AssistantTurn = {
  role: 'user' | 'assistant'
  content: string
}

// These fallback limits describe the fixed request format, not the model context.
export const questionLimit = 4_000
const MAX_REQUEST_MESSAGES = 20

export type ChatLimits = {
  contextMaxCharacters: number
  maxMessageCharacters: number
  maxMessages: number
}

// When quota data is unavailable, the server remains the authority for context trimming.
const REQUEST_FORMAT_LIMITS: ChatLimits = {
  contextMaxCharacters: questionLimit * MAX_REQUEST_MESSAGES,
  maxMessageCharacters: questionLimit,
  maxMessages: MAX_REQUEST_MESSAGES,
}

export function chatContext(
  history: AssistantTurn[],
  question: string,
  limits: ChatLimits = REQUEST_FORMAT_LIMITS,
) {
  const turns: AssistantTurn[] = [{ role: 'user', content: question }]
  let remaining = limits.contextMaxCharacters - question.length
  for (let i = history.length - 1; i > 0 && turns.length + 2 <= limits.maxMessages; i -= 2) {
    const user = history[i - 1]
    const reply = history[i]
    if (
      user.role !== 'user' ||
      reply.role !== 'assistant' ||
      !user.content.trim() ||
      !reply.content.trim()
    )
      continue
    // Keep the full reply on screen. Only the context sent back to the model is bounded.
    const content = reply.content
      .slice(0, limits.maxMessageCharacters)
      .replace(/[\uD800-\uDBFF]$/, '')
      .trim()
    remaining -= user.content.length + content.length
    if (remaining < 0) break
    if (content) turns.unshift(user, { role: 'assistant', content })
  }
  return turns
}

/**
 * Counts the UTF-16 characters in the same bounded context sent to the server.
 * The provider's token window is not the application's character budget.
 */
export function contextUsage(history: AssistantTurn[], question: string, limits: ChatLimits) {
  const turns = chatContext(history, question, limits)
  const used = turns.reduce((total, turn) => total + turn.content.length, 0)
  return {
    used,
    maximum: limits.contextMaxCharacters,
    omittedExchanges: Math.max(0, (history.length - turns.length + 1) / 2),
  }
}

export function generationError(cause: unknown) {
  if (cause instanceof HttpError) {
    if (cause.status === 429)
      return 'Лимит исчерпан. Новые генерации будут доступны в 00:00 по Москве.'
    if (cause.status === 400 || cause.status === 413)
      return 'Проверьте текст вопроса. Максимум ' + questionLimit + ' символов.'
    if (cause.status === 401) return 'Сессия истекла. Войдите снова.'
  }
  return 'Не удалось получить ответ. Попробуйте ещё раз.'
}

export async function streamAssistantReply(
  messages: AssistantTurn[],
  onToken: (token: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const token = await getAccessToken()
  const response = await fetch(apiOrigin + '/api/v1/assistant/chat', {
    method: 'POST',
    signal,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      Accept: 'text/event-stream, application/problem+json',
    },
    body: JSON.stringify({ messages }),
    cache: 'no-store',
  })

  if (!response.ok) {
    if (response.status === 401) invalidateSession(token)
    throw new HttpError(response.status, 'Не удалось получить ответ.')
  }
  if (!response.body) throw new Error('Empty stream')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let hasText = false
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) throw new Error('Incomplete stream')
      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() ?? ''
      for (const event of events) {
        const lines = event.split(/\r?\n/)
        const type = lines
          .find((line) => line.startsWith('event:'))
          ?.slice(6)
          .trim()
        if (type === 'error') throw new Error('Generation failed')
        if (type === 'done' && hasText) return
        if (type !== 'token') continue
        const data = lines
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5))
          .join('\n')
        const text: unknown = JSON.parse(data)?.text
        if (typeof text !== 'string') throw new Error('Invalid token')
        if (text.trim()) hasText = true
        onToken(text)
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}
