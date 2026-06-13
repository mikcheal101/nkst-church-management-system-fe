import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { useAuth, hasPermission } from '../../context/AuthContext'

export default function ProtectedRoute({ children, permission }: { children: React.ReactNode; permission?: string }) {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-screen">{t('common.loading')}</div>
  if (!user) return <Navigate to="/login" replace />
  if (permission && !hasPermission(user, permission)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}
