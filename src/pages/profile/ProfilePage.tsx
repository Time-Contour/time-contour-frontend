import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { updateAccount } from '../../auth/session'
import type { AccountAction } from '../../auth/session'
import { useAppLayout } from '../../layouts/useAppLayout'
import { ProfileDetails } from './ProfileDetails'
import { SecuritySettings } from './SecuritySettings'
import { PreferencesSettings } from './PreferencesSettings'
import { ServiceProfile } from './ServiceProfile'
import { ProfileAside } from './ProfileAside'
import { ProfileTabs } from './ProfileTabs'
import { parseProfileTab } from './profile-tabs'
import type { ProfileTab } from './profile-tabs'
export function ProfilePage() {
  const { user, density, setDensity, notify } = useAppLayout()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseProfileTab(searchParams.get('tab'))
  const [pending, setPending] = useState(false)
  function changeTab(next: ProfileTab) {
    setSearchParams(next === 'profile' ? {} : { tab: next }, { replace: true })
  }
  async function action(name: AccountAction) {
    setPending(true)
    try {
      await updateAccount(name, tab)
    } catch {
      notify('Не удалось открыть настройки аккаунта. Попробуйте ещё раз.')
      setPending(false)
    }
  }
  return (
    <>
      <ProfileTabs tab={tab} changeTab={changeTab} />
      <div
        className="profile-grid"
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        key={tab}
      >
        <div>
          {tab === 'profile' ? (
            <>
              <ProfileDetails user={user} pending={pending} action={action} />
              <ServiceProfile />
            </>
          ) : tab === 'security' ? (
            <SecuritySettings user={user} pending={pending} action={action} />
          ) : (
            <PreferencesSettings density={density} setDensity={setDensity} notify={notify} />
          )}
        </div>
        <ProfileAside user={user} pending={pending} action={action} changeTab={changeTab} />
      </div>
    </>
  )
}
