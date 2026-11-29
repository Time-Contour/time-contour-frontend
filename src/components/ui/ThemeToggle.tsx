import { useTheme } from '../../theme/useTheme'
import { Icon } from './Icon'
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="theme-switch" role="group" aria-label="Тема оформления">
      <button
        className={theme === 'light' ? 'selected' : ''}
        aria-pressed={theme === 'light'}
        aria-label="Светлая тема"
        title="Светлая тема"
        onClick={() => setTheme('light')}
      >
        <Icon name="sun" size={21} />
      </button>
      <button
        className={theme === 'dark' ? 'selected' : ''}
        aria-pressed={theme === 'dark'}
        aria-label="Тёмная тема"
        title="Тёмная тема"
        onClick={() => setTheme('dark')}
      >
        <Icon name="moon" size={21} />
      </button>
    </div>
  )
}
