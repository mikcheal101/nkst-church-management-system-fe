import { render, screen } from '@testing-library/react'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
  Trans: ({ children }: any) => children,
}))

const mockUseAuth = vi.fn()

vi.mock('./context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('./shared/components/LanguageSwitcher', () => ({
  default: () => <div data-testid="language-switcher" />,
}))

vi.mock('./shared/components/ProtectedRoute', () => ({
  default: ({ children }: any) => <div data-testid="protected-route">{children}</div>,
}))

vi.mock('./shared/components/PermissionRoute', () => ({
  default: ({ children }: any) => <div data-testid="permission-route">{children}</div>,
}))

vi.mock('./components/Layout', () => ({
  default: ({ children }: any) => <div data-testid="layout">{children}</div>,
}))

vi.mock('./pages/Login', () => ({ default: () => <div>login</div> }))
vi.mock('./pages/ForgotPassword', () => ({ default: () => <div>forgot</div> }))
vi.mock('./pages/ResetPassword', () => ({ default: () => <div>reset</div> }))
vi.mock('./pages/Dashboard', () => ({ default: () => <div>dashboard</div> }))
vi.mock('./pages/Members', () => ({ default: () => <div>members</div> }))
vi.mock('./pages/Pastors', () => ({ default: () => <div>pastors</div> }))
vi.mock('./pages/PastorDetail', () => ({ default: () => <div>pastorDetail</div> }))
vi.mock('./pages/Elders', () => ({ default: () => <div>elders</div> }))
vi.mock('./pages/Deacons', () => ({ default: () => <div>deacons</div> }))
vi.mock('./pages/PersonDetail', () => ({ default: () => <div>personDetail</div> }))
vi.mock('./pages/Announcements', () => ({ default: () => <div>announcements</div> }))
vi.mock('./pages/Contributions', () => ({ default: () => <div>contributions</div> }))
vi.mock('./pages/Projects', () => ({ default: () => <div>projects</div> }))
vi.mock('./pages/Churches', () => ({ default: () => <div>churches</div> }))
vi.mock('./pages/ChurchDetail', () => ({ default: () => <div>churchDetail</div> }))
vi.mock('./pages/Notifications', () => ({ default: () => <div>notifications</div> }))
vi.mock('./pages/Settings', () => ({ default: () => <div>settings</div> }))
vi.mock('./pages/Profile', () => ({ default: () => <div>profile</div> }))
vi.mock('./pages/Admins', () => ({ default: () => <div>admins</div> }))

let capturedRoutes: any[] = []

vi.mock('react-router-dom', () => {
  function Route({ path, element }: any) {
    capturedRoutes.push({ path, element })
    return <div data-testid={`route-${path}`}>{element}</div>
  }
  function Routes({ children }: any) {
    return <div data-testid="routes">{children}</div>
  }
  function Navigate({ to, replace }: any) {
    return <div data-testid="navigate" data-to={to} data-replace={String(replace)} />
  }
  return { Route, Routes, Navigate }
})

import App from './App'

beforeEach(() => {
  vi.clearAllMocks()
  capturedRoutes = []
})

describe('App', () => {
  it('renders LanguageSwitcher when user is null', () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<App />)
    expect(screen.getByTestId('language-switcher')).toBeInTheDocument()
  })

  it('hides LanguageSwitcher when user is logged in', () => {
    mockUseAuth.mockReturnValue({ user: { username: 'admin' } })
    render(<App />)
    expect(screen.queryByTestId('language-switcher')).not.toBeInTheDocument()
  })

  it('renders the routes container', () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<App />)
    expect(screen.getByTestId('routes')).toBeInTheDocument()
  })

  it('includes root redirect route', () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<App />)
    const route = capturedRoutes.find((r) => r.path === '/')
    expect(route).toBeDefined()
  })

  it('includes login route', () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<App />)
    const route = capturedRoutes.find((r) => r.path === '/login')
    expect(route).toBeDefined()
  })

  it('includes dashboard route', () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<App />)
    const route = capturedRoutes.find((r) => r.path === '/dashboard')
    expect(route).toBeDefined()
  })

  it('includes members route', () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<App />)
    const route = capturedRoutes.find((r) => r.path === '/members')
    expect(route).toBeDefined()
  })

  it('includes wildcard fallback route', () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<App />)
    const route = capturedRoutes.find((r) => r.path === '*')
    expect(route).toBeDefined()
  })
})
