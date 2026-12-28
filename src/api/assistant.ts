import { getAccessToken, invalidateSession } from '../auth/session'
import { apiOrigin, HttpError } from './http'

export type AssistantTurn = {
  role: 'user' | 'assistant'
  content: string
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
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ messages }),
    cache: 'no-store',
  })

  if (!response.ok) {
    if (response.status === 401) invalidateSession(token)
    const problem = await response.json().catch(() => null)
    throw new HttpError(
      response.status,
      typeof problem?.detail === 'string'
        ? problem.detail
        : 'Не удалось получить ответ ассистента.',
    )
  }
  if (!response.body) throw new Error('Сервер не поддерживает потоковую передачу ответа.')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() ?? ''
      for (const event of events) {
        const lines = event.split(/\r?\n/)
        const eventType = lines.find((line) => line.startsWith('event:'))?.slice(6).trim()
        const data = lines
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n')
        if (!data) continue
        if (eventType === 'error') throw new Error(data)
        if (eventType === 'token') onToken(data)
      }
    }
  } finally {
    reader.releaseLock()
  }
}
