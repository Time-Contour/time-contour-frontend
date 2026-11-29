// Adapted from alexruix / fluffy-starfish-52 (Uiverse.io, MIT).
const delays = [0, 1, 2, 1, 2, 3, 2, 3, 4]
export function Loader({ small = false, label = 'Загрузка' }: { small?: boolean; label?: string }) {
  return (
    <span
      className={`loader-status ${small ? 'loader-status-small' : ''}`}
      role="status"
      aria-label={label}
    >
      <span className="ripple-loader" aria-hidden="true">
        {delays.map((delay, index) => (
          <span key={index} className={`ripple-cell delay-${delay}`} />
        ))}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  )
}
