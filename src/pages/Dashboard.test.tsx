import { render, screen, waitFor } from '@testing-library/react'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'admin', roles: ['ROLE_ADMIN'], permissions: [] },
    login: vi.fn(), logout: vi.fn(), loading: false,
  }),
  AuthProvider: ({ children }: any) => <>{children}</>,
}))

const mockUseDashboardCounters = vi.fn()
vi.mock('../hooks/useDashboard', () => ({
  useDashboardCounters: (...args: any[]) => mockUseDashboardCounters(...args),
}))

import Dashboard from './Dashboard'
import { useDashboardCounters } from '../hooks/useDashboard'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Dashboard', () => {
  it('renders loading state with dash placeholders', () => {
    mockUseDashboardCounters.mockReturnValue({ data: undefined, isLoading: true })
    render(<Dashboard />)
    const dashes = screen.getAllByText('—')
    expect(dashes.length).toBe(5)
  })

  it('renders dashboard with counters data', () => {
    mockUseDashboardCounters.mockReturnValue({
      data: { members: 150, contributions: 2500000, churches: 12, projects: 5, announcements: 3, dailyMessage: 'God is good' },
      isLoading: false,
    })
    render(<Dashboard />)
    expect(screen.getByText('150')).toBeInTheDocument()
    expect(screen.getByText('₦2.5M')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(document.querySelector('.verse-text')?.textContent).toContain('God is good')
  })

  it('renders daily message when present and hides verse ref', () => {
    mockUseDashboardCounters.mockReturnValue({
      data: { dailyMessage: 'Be strong', members: 0, contributions: 0, churches: 0, projects: 0, announcements: 0 },
      isLoading: false,
    })
    render(<Dashboard />)
    expect(document.querySelector('.verse-text')?.textContent).toContain('Be strong')
    expect(document.querySelector('.verse-ref')).toBeNull()
  })

  it('renders fallback verse when no daily message', () => {
    mockUseDashboardCounters.mockReturnValue({
      data: { members: 0, contributions: 0, churches: 0, projects: 0, announcements: 0 },
      isLoading: false,
    })
    render(<Dashboard />)
    const date = new Date().getDate()
    const idx = date % 5
    expect(document.querySelector('.verse-ref')?.textContent).toContain(`verses.${idx}.ref`)
  })

  it('shows zero values for counters when data is empty', () => {
    mockUseDashboardCounters.mockReturnValue({
      data: { members: 0, contributions: 0, churches: 0, projects: 0, announcements: 0 },
      isLoading: false,
    })
    render(<Dashboard />)
    expect(screen.getByText('dashboard.members')).toBeInTheDocument()
    expect(screen.getByText('dashboard.contributions')).toBeInTheDocument()
    expect(screen.getByText('dashboard.churches')).toBeInTheDocument()
    expect(screen.getByText('dashboard.projects')).toBeInTheDocument()
    expect(screen.getByText('dashboard.announcements')).toBeInTheDocument()
  })

  it('formats contributions in K for thousands', () => {
    mockUseDashboardCounters.mockReturnValue({
      data: { members: 0, contributions: 50000, churches: 0, projects: 0, announcements: 0 },
      isLoading: false,
    })
    render(<Dashboard />)
    expect(screen.getByText('₦50.0K')).toBeInTheDocument()
  })

  it('shows welcome message with username', () => {
    mockUseDashboardCounters.mockReturnValue({
      data: { members: 0, contributions: 0, churches: 0, projects: 0, announcements: 0 },
      isLoading: false,
    })
    render(<Dashboard />)
    expect(screen.getByText('dashboard.welcome')).toBeInTheDocument()
  })

  it('renders description cards section', () => {
    mockUseDashboardCounters.mockReturnValue({
      data: { members: 0, contributions: 0, churches: 0, projects: 0, announcements: 0 },
      isLoading: false,
    })
    render(<Dashboard />)
    expect(screen.getByText('dashboard.membersDesc')).toBeInTheDocument()
    expect(screen.getByText('dashboard.contributionsDesc')).toBeInTheDocument()
    expect(screen.getByText('dashboard.churchesDesc')).toBeInTheDocument()
    expect(screen.getByText('dashboard.projectsDesc')).toBeInTheDocument()
  })
})
