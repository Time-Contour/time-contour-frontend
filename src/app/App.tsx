import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { LoadingScreen } from '../components/ui/LoadingScreen'
import { AppLayout } from '../layouts/AppLayout'
import { HomePage } from '../pages/home/HomePage'
import { LoginPage } from '../pages/login/LoginPage'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { WorkspacePage } from '../pages/workspace/WorkspacePage'
export default function App() {
  const session = useAuth()
  if (session.status === 'loading') return <LoadingScreen />
  const authenticated = session.status === 'authenticated' && session.user !== null
  return (
    <Routes>
      <Route
        path="/login"
        element={
          authenticated ? <Navigate to="/home" replace /> : <LoginPage error={session.error} />
        }
      />
      <Route
        element={
          authenticated && session.user ? (
            <AppLayout user={session.user} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="home" element={<HomePage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="works" element={<WorkspacePage />} />
        <Route path="departments" element={<WorkspacePage />} />
        <Route path="risks" element={<WorkspacePage />} />
        <Route path="reports" element={<WorkspacePage />} />
        <Route path="*" element={<WorkspacePage />} />
      </Route>
    </Routes>
  )
}
