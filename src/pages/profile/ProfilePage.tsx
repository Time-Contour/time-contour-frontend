import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AccountEditor } from './AccountEditor'
import type { AccountAction } from '../../auth/session'
import { useAppLayout } from '../../layouts/useAppLayout'
import { ProfileDetails } from './ProfileDetails'
import { SecuritySettings } from './SecuritySettings'
import { PreferencesSettings } from './PreferencesSettings'
import { ProfileSidebar } from './ProfileSidebar'
import { ProfileTabs } from './ProfileTabs'
import { parseProfileTab } from './profile-tabs'
import type { ProfileTab } from './profile-tabs'
export function ProfilePage() {
  const { user, notify, reloadProfile } = useAppLayout()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseProfileTab(searchParams.get('tab'))
  const [editing, setEditing] = useState<AccountAction | null>(null)
  const pending = editing !== null
  function changeTab(next: ProfileTab) {
    setSearchParams(next === 'profile' ? {} : { tab: next }, { replace: true })
  }
  async function action(name: AccountAction) {
    setEditing(name)
  }
  return (
    <>
      <AccountEditor
        action={editing}
        user={user}
        close={() => setEditing(null)}
        saved={() => {
          reloadProfile()
          notify(
            editing === 'UPDATE_PASSWORD'
              ? 'Пароль изменён.'
              : editing === 'UPDATE_EMAIL'
                ? 'Электронная почта изменена.'
                : 'Профиль обновлён.',
            'success',
          )
        }}
        failed={() =>
          notify('Не удалось сохранить изменения аккаунта. Проверьте данные и повторите попытку.')
        }
      />
      <ProfileTabs tab={tab} changeTab={changeTab} />
      <div
        className={`profile-grid ${tab === 'profile' ? 'profile-grid-overview' : ''}`}
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        key={tab}
      >
        <div>
          {tab === 'profile' ? (
            <ProfileDetails user={user} pending={pending} action={action} />
          ) : tab === 'security' ? (
            <SecuritySettings user={user} pending={pending} action={action} />
          ) : (
            <PreferencesSettings />
          )}
        </div>
        {tab === 'profile' && <ProfileSidebar user={user} pending={pending} action={action} />}
      </div>
    </>
  )
}
