import { CircleAlert, CheckCheck, Clock3, RotateCw, Sparkles } from 'lucide-react'
import { states } from '../../api/workspace'

const icons = {
  FAILED: CircleAlert,
  ANALYZED: CheckCheck,
  PENDING: Clock3,
  RETRY: RotateCw,
  PROCESSING: Sparkles,
}

export function AnalysisStatus({ status, count }: { status: keyof typeof states; count?: number }) {
  const Icon = icons[status] ?? Clock3
  return (
    <span className="analysis-status" data-status={status}>
      <Icon aria-hidden size={15} />
      {states[status]}
      {count !== undefined && <b>{count}</b>}
    </span>
  )
}
