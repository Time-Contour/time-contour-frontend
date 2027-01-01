import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { navigation } from '../app/navigation'

const items = [...navigation, { path: '/profile', label: 'Кабинет' }]

/** Основная навигация с плавающим индикатором активного раздела. */
export function PrimaryNavigation() {
  const route = useLocation().pathname
  const container = useRef<HTMLElement>(null)
  const [indicator, setIndicator] = useState({ left: 0, width: 0 })
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const nav = container.current
    if (!nav) return
    const measure = () => {
      const active = nav.querySelector<HTMLAnchorElement>('a.is-active')
      if (!active) {
        setIndicator({ left: 0, width: 0 })
        return
      }
      setIndicator({ left: active.offsetLeft, width: active.offsetWidth })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    const frame = window.requestAnimationFrame(() => setReady(true))
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [route])

  return (
    <nav
      ref={container}
      className="desktop-navigation"
      aria-label="Основная навигация"
      data-ready={ready ? 'true' : 'false'}
    >
      <span
        className="nav-indicator"
        aria-hidden="true"
        style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }}
      />
      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) => (isActive ? 'is-active' : '')}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
