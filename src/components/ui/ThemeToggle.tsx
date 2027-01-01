import { useTheme } from '../../theme/useTheme'
import { Icon } from './Icon'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="theme-switch" data-theme={theme} role="group" aria-label="Тема оформления">
      <button
        type="button"
        className={theme === 'light' ? 'selected' : ''}
        aria-pressed={theme === 'light'}
        aria-label="Светлая тема"
        title="Светлая тема"
        onClick={() => setTheme('light')}
      >
        <Icon name="sun" size={18} />
      </button>
      <button
        type="button"
        className={theme === 'dark' ? 'selected' : ''}
        aria-pressed={theme === 'dark'}
        aria-label="Тёмная тема"
        title="Тёмная тема"
        onClick={() => setTheme('dark')}
      >
        <Icon name="moon" size={18} />
      </button>
    </div>
  )
}
