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
  if (!limits) {
    return <span className="assistant-context-unavailable">Контекст: недоступен</span>
  }

  const { used, maximum, omittedExchanges } = contextUsage(history, question, limits)
  const ratio = Math.min(1, used / maximum)
  const percent = Math.floor(ratio * PERCENT_MULTIPLIER)
  const description =
    `Контекст запроса: ${used.toLocaleString('ru-RU')} из ${maximum.toLocaleString('ru-RU')} символов` +
    (omittedExchanges > 0 ? '. Старые реплики не войдут в контекст.' : '.')
  return (
    <div
      className="assistant-context"
      data-near-limit={ratio >= NEAR_LIMIT_RATIO}
      title={description}
    >
      <span className="assistant-context-label">Контекст</span>
      <meter min={0} max={maximum} value={used} aria-label={description} />
      <span className="assistant-context-value" aria-hidden="true">
        {percent}%
      </span>
      {omittedExchanges > 0 && <span className="assistant-context-trimmed">История сокращена</span>}
    </div>
  )
}
