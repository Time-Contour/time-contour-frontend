import { CircleDot, CheckCheck, Clock3, Eye, ShieldAlert } from 'lucide-react'
import { levels, riskStatuses, type Risk } from '../../api/workspace'

const statusIcons = {
  OPEN: CircleDot,
  ACKNOWLEDGED: Eye,
  IN_PROGRESS: Clock3,
  RESOLVED: CheckCheck,
}

export function RiskBadges({
  severity,
  status,
  current = true,
}: Pick<Risk, 'severity' | 'status'> & { current?: boolean }) {
  const StatusIcon = statusIcons[status]
  return (
    <div className="risk-badges">
      <span className="tc-status risk-severity" data-severity={severity}>
        <ShieldAlert size={14} aria-hidden /> {levels[severity]} критичность
      </span>
      <span className="tc-status" data-status={current ? status : 'ARCHIVE'}>
        <StatusIcon size={14} aria-hidden /> {!current && 'Архив · '}
        {riskStatuses[status]}
      </span>
    </div>
  )
}
