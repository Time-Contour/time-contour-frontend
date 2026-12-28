import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { LoadingScreen } from '../components/ui/LoadingScreen'
import { AppLayout } from '../layouts/AppLayout'
import { HomePage } from '../pages/home/HomePage'
import { LoginPage } from '../pages/login/LoginPage'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { WorksPage } from '../pages/works/WorksPage'
import { WorkDetailPage } from '../pages/works/WorkDetailPage'
import { DepartmentsPage } from '../pages/departments/DepartmentsPage'
import { RisksPage } from '../pages/risks/RisksPage'
import { ReportsPage } from '../pages/reports/ReportsPage'
import { AssistantPage } from '../pages/assistant/AssistantPage'
import { NotFoundPage } from '../pages/workspace/NotFoundPage'

export default function App() {
  const session = useAuth()
  if (session.status === 'loading') return <LoadingScreen />
  const authenticated = session.status === 'authenticated'
  return (
    <Routes>
      <Route
        path="/login"
        element={authenticated ? <Navigate to="/home" replace /> : <LoginPage error={session.error} />}
      />
      <Route element={authenticated ? <AppLayout /> : <Navigate to="/login" replace />}>
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="home" element={<HomePage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="works" element={<WorksPage />} />
        <Route path="works/:workId" element={<WorkDetailPage />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="risks" element={<RisksPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
