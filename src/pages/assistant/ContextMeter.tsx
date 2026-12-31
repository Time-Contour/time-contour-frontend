import type { AssistantTurn, ChatLimits } from '../../api/assistant'
import { contextUsage } from '../../api/assistant'

const NEAR_LIMIT_RATIO = 0.85
const PERCENT_MULTIPLIER = 100

type Props = {
  history: AssistantTurn[]
  question: string
  limits: ChatLimits | null
}

export function ContextMeter({ history, question, limits }: Props) {
  if (!limits) return <span className="assistant-context-unavailable">Контекст: недоступен</span>

  const { used, maximum, omittedExchanges } = contextUsage(history, question, limits)
  const ratio = Math.min(1, used / maximum)
  const percent = Math.floor(ratio * PERCENT_MULTIPLIER)
  const description =
    `Контекст запроса: ${used.toLocaleString('ru-RU')} из ${maximum.toLocaleString('ru-RU')} символов` +
    (omittedExchanges > 0 ? '. При отправке старые реплики будут удалены.' : '.')
  return (
    <div
      className="assistant-context"
      data-near-limit={ratio >= NEAR_LIMIT_RATIO}
      title={description}
    >
      <meter className="sr-only" min={0} max={maximum} value={used} aria-label={description} />
      <svg className="assistant-context-ring" viewBox="0 0 32 32" aria-hidden="true">
        <circle
          className="assistant-ring-track"
          cx="16"
          cy="16"
          r="13"
          fill="none"
          strokeWidth="3"
        />
        <circle
          className="assistant-ring-fill"
          cx="16"
          cy="16"
          r="13"
          fill="none"
          strokeWidth="3"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - ratio * 100}
          strokeLinecap="round"
        />
      </svg>
      <span>Контекст</span>
      <span className="assistant-context-value" aria-hidden="true">
        {percent}%
      </span>
      {omittedExchanges > 0 && (
        <span className="assistant-context-trimmed">История сократится</span>
      )}
    </div>
  )
}
