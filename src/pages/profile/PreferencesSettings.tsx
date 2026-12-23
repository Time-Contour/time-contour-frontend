import { Icon } from '../../components/ui/Icon'
import { useTheme } from '../../theme/useTheme'
export function PreferencesSettings() {
  const { theme, setTheme } = useTheme()
  return (
    <section className="panel preferences-panel">
      <div className="section-heading">
        <div>
          <h2>Настройки интерфейса</h2>
        </div>
      </div>
      <div className="preference-row">
        <div>
          <h3>Тема оформления</h3>
        </div>
        <div className="segmented" role="group" aria-label="Тема оформления">
          {(
            [
              { id: 'light', label: 'Светлая' },
              { id: 'dark', label: 'Тёмная' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              aria-pressed={theme === option.id}
              className={theme === option.id ? 'selected' : ''}
              onClick={() => setTheme(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="preference-row">
        <div>
          <h3>Язык интерфейса</h3>
        </div>
        <span className="preference-value">Русский</span>
      </div>
      <div className="notice">
        <Icon name="info" size={18} />
        Анимации учитывают системную настройку уменьшения движения.
      </div>
    </section>
  )
}
