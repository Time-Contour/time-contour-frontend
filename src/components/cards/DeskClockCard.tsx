import { useEffect, useState } from 'react'
import { Icon } from '../ui/Icon'

const CLOCK_REFRESH_INTERVAL_MS = 30000

// Layout adapted from KSAplay / mean-dolphin-87; the card shows actual local time, not sample weather.
export function DeskClockCard() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), CLOCK_REFRESH_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [])
  const date = new Intl.DateTimeFormat('ru', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now)
  return (
    <section className="desk-clock" aria-label="Текущая дата и время">
      <div className="desk-clock-face">
        <div className="clock-orbits" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="clock-meta">
          <span>Сегодня</span>
          <Icon name="clock" size={20} />
        </div>
        <time dateTime={now.toISOString()} className="clock-time">
          {new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' }).format(now)}
        </time>
        <p>{new Intl.DateTimeFormat('ru', { weekday: 'long' }).format(now)}</p>
      </div>
      <div className="desk-clock-date">
        <Icon name="calendar" size={16} />
        <span>{date}</span>
        <span className="clock-zone">{Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
      </div>
    </section>
  )
}
