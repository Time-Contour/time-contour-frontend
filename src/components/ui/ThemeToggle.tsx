import { useTheme } from '../../theme/useTheme'
import { Icon } from './Icon'
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const label = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'
  return (
    <button
      className="icon-button theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
    </button>
  )
}
