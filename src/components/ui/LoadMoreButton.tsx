import { ChevronDown, LoaderCircle, RotateCw } from 'lucide-react'
import { Button } from './Button'

export function LoadMoreButton({
  loading = false,
  retry = false,
  compact = false,
  label,
  onClick,
}: {
  loading?: boolean
  retry?: boolean
  compact?: boolean
  label?: string
  onClick: () => void
}) {
  const Icon = loading ? LoaderCircle : retry ? RotateCw : ChevronDown
  const text = loading ? 'Загрузка…' : retry ? 'Повторить' : 'Показать ещё'
  return (
    <Button
      secondary
      className={`tc-more-button${compact ? ' is-compact' : ''}`}
      disabled={loading}
      aria-busy={loading}
      aria-label={loading ? text : (label ?? text)}
      onClick={onClick}
    >
      <span>{text}</span>
      <Icon size={17} aria-hidden className="tc-more-icon" />
    </Button>
  )
}
