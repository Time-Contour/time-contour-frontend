import { useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { profileTabs } from './profile-tabs'
import type { ProfileTab } from './profile-tabs'

type ProfileTabsProps = { tab: ProfileTab; changeTab: (next: ProfileTab) => void }

export function ProfileTabs({ tab, changeTab }: ProfileTabsProps) {
  const container = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState({ left: 0, width: 0 })
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const root = container.current
    if (!root) return
    const measure = () => {
      const active = root.querySelector<HTMLButtonElement>('button[aria-selected="true"]')
      if (!active) return
      setIndicator({ left: active.offsetLeft, width: active.offsetWidth })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    const frame = window.requestAnimationFrame(() => setReady(true))
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [tab])

  return (
    <div
      className="tabs"
      ref={container}
      role="tablist"
      aria-label="Настройки аккаунта"
      data-ready={ready ? 'true' : 'false'}
    >
      <span
        className="tabs-indicator"
        aria-hidden="true"
        style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }}
      />
      {profileTabs.map((i, index) => (
        <button
          key={i.id}
          id={`tab-${i.id}`}
          role="tab"
          aria-selected={tab === i.id}
          aria-controls={`panel-${i.id}`}
          tabIndex={tab === i.id ? 0 : -1}
          className={tab === i.id ? 'tab-active' : ''}
          onClick={() => changeTab(i.id)}
          onKeyDown={(e) => {
            if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
              e.preventDefault()
              const ids = profileTabs.map((item) => item.id)
              const next =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? 2
                    : (index + (e.key === 'ArrowRight' ? 1 : 2)) % 3
              changeTab(ids[next])
              document.getElementById(`tab-${ids[next]}`)?.focus()
            }
          }}
        >
          <Icon name={i.icon} size={16} />
          {i.name}
        </button>
      ))}
    </div>
  )
}
