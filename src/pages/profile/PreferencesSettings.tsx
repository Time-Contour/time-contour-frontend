import { Icon } from '../../components/ui/Icon'
import type { Density } from '../../hooks/useDensity'
type PreferencesProps = {
  density: Density
  setDensity: (value: Density) => void
  notify: (message: string) => void
}
const densityOptions = [
  { id: 'comfortable', label: 'Обычная' },
  { id: 'compact', label: 'Компактная' },
] as const
export function PreferencesSettings({ density, setDensity, notify }: PreferencesProps) {
  return (
    <section className="panel preferences-panel">
      <div className="section-heading">
        <div>
          <h2>Настройки интерфейса</h2>
          <p className="muted">Сделайте пространство удобным для себя.</p>
        </div>
      </div>
      <div className="preference-row">
        <div>
          <h3>Плотность интерфейса</h3>
          <p>Расстояние между элементами рабочего пространства.</p>
        </div>
        <div className="segmented" role="group" aria-label="Плотность интерфейса">
          {densityOptions.map((i) => (
            <button
              key={i.id}
              aria-pressed={density === i.id}
              className={density === i.id ? 'selected' : ''}
              onClick={() => {
                setDensity(i.id)
                notify('Настройки интерфейса применены.')
              }}
            >
              {i.label}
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
