import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import { useAuth, hasPermission } from '../context/AuthContext'

const languages = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'tiv', label: 'Tiv' },
  { code: 'ha', label: 'Hausa' },
]

const navItems: { to: string; icon: string; labelKey: string; permission?: string }[] = [
  { to: '/dashboard', icon: '▦', labelKey: 'nav.dashboard' },
  { to: '/members', icon: '👥', labelKey: 'nav.members', permission: 'people:read' },
  { to: '/announcements', icon: '📢', labelKey: 'nav.announcements', permission: 'announcement:read' },
  { to: '/contributions', icon: '💰', labelKey: 'nav.contributions', permission: 'contribution:read' },
  { to: '/churches', icon: '⛪', labelKey: 'nav.churches' },
  { to: '/projects', icon: '📋', labelKey: 'nav.projects' },
  { to: '/notifications', icon: '🔔', labelKey: 'nav.notifications' },
  { to: '/settings', icon: '⚙', labelKey: 'nav.settings', permission: 'settings:admin' },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function closeSidebar() { setSidebarOpen(false) }

  const visibleItems = navItems.filter(
    (item) => !item.permission || hasPermission(user, item.permission),
  )

  return (
    <div className={`layout${sidebarOpen ? ' sidebar-open' : ''}`}>
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-top">
            <div className="sidebar-brand-icon" />
            <div className="sidebar-brand-text">
              <div className="sidebar-brand-name">NKST</div>
              <div className="sidebar-brand-sub">
                Nongo u Kristu u ken Sudan hen Tiv
              </div>
            </div>
          </div>
          <div className="sidebar-tiv-pattern" />
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-section">{t('nav.dashboard')}</div>
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard'}
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <span className="icon">{item.icon}</span>
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-item" onClick={logout} style={{ cursor: 'pointer' }}>
            <span className="icon">🚪</span>
            {t('auth.logout')}
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <header className="main-header">
          <div className="main-header-inner">
            <div className="header-left">
              <button className="hamburger" onClick={() => setSidebarOpen(true)} aria-label="Menu">
                <span /><span /><span />
              </button>
              <div className="header-search">
                <span>🔍</span>
                <input type="text" placeholder={t('common.search') + '...'} />
              </div>
            </div>
            <div className="header-right">
              <div className="lang-select-btn">
                <svg className="lang-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                <span className="lang-code">{i18n.language.toUpperCase()}</span>
                <svg className="lang-chevron" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
                <select
                  value={i18n.language}
                  onChange={(e) => { i18n.changeLanguage(e.target.value); localStorage.setItem('i18nextLng', e.target.value) }}
                  aria-label="Switch language"
                >
                  {languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
                </select>
              </div>
              <a href="/notifications" className="header-btn">
                🔔
                <span className="header-badge" />
              </a>
              <a href="/profile" className="header-user" style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="header-avatar">
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span className="header-user-name">{user?.username}</span>
              </a>
            </div>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  )
}
