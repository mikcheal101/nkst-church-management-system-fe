import { useTranslation } from 'react-i18next'
import { Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Dashboard from './pages/Dashboard'
import Members from './pages/Members'
import Announcements from './pages/Announcements'
import Contributions from './pages/Contributions'
import Projects from './pages/Projects'
import Churches from './pages/Churches'
import Notifications from './pages/Notifications'
import Settings from './pages/Settings'
import Profile from './pages/Profile'
import Layout from './components/Layout'
import LanguageSwitcher from './shared/components/LanguageSwitcher'
import ProtectedRoute from './shared/components/ProtectedRoute'

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-screen">{t('common.loading')}</div>
  if (user) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

export default function App() {
  const { user } = useAuth()
  return (
    <>
      {!user && <LanguageSwitcher />}
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
        <Route path="/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
        <Route path="/members" element={<ProtectedRoute permission="people:read"><Layout><Members /></Layout></ProtectedRoute>} />
        <Route path="/announcements" element={<ProtectedRoute permission="announcement:read"><Layout><Announcements /></Layout></ProtectedRoute>} />
        <Route path="/contributions" element={<ProtectedRoute permission="contribution:read"><Layout><Contributions /></Layout></ProtectedRoute>} />
        <Route path="/churches" element={<ProtectedRoute><Layout><Churches /></Layout></ProtectedRoute>} />
        <Route path="/projects" element={<ProtectedRoute><Layout><Projects /></Layout></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Layout><Notifications /></Layout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute permission="settings:admin"><Layout><Settings /></Layout></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Layout><Profile /></Layout></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  )
}
