import {
  ArrowRight,
  House,
  Monitor,
  Search,
  KeyRound,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Info,
  LayoutGrid,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  Moon,
  RotateCw,
  Settings2,
  ShieldCheck,
  Sun,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'

const icons = {
  grid: LayoutGrid,
  home: House,
  monitor: Monitor,
  search: Search,
  key: KeyRound,
  works: BriefcaseBusiness,
  users: UsersRound,
  risk: CircleAlert,
  chart: ChartNoAxesColumnIncreasing,
  user: UserRound,
  arrow: ArrowRight,
  chevron: ChevronRight,
  logout: LogOut,
  mail: Mail,
  lock: LockKeyhole,
  shield: ShieldCheck,
  check: Check,
  clock: Clock3,
  calendar: CalendarDays,
  settings: Settings2,
  menu: Menu,
  close: X,
  sun: Sun,
  moon: Moon,
  refresh: RotateCw,
  info: Info,
} as const

export type IconName = keyof typeof icons

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const LucideIcon = icons[name]
  return <LucideIcon size={size} strokeWidth={1.75} aria-hidden="true" focusable="false" />
}
