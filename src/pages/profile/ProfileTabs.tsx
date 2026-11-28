import { Icon } from '../../components/ui/Icon'
import { profileTabs } from './profile-tabs'
import type { ProfileTab } from './profile-tabs'
type ProfileTabsProps = { tab: ProfileTab; changeTab: (next: ProfileTab) => void }
export function ProfileTabs({ tab, changeTab }: ProfileTabsProps) {
  return (
    <div className="tabs" role="tablist" aria-label="Настройки аккаунта">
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
          <Icon name={i.icon} size={17} />
          {i.name}
        </button>
      ))}
    </div>
  )
}
