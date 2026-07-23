import { render, screen, fireEvent } from '@testing-library/react'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}))

const mockLogout = vi.fn()
const mockUseAuth = vi.fn()

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('react-router-dom', () => {
  const NavLink = ({ to, children, className }: any) => (
    <a href={to} className={typeof className === 'function' ? className({ isActive: false }) : className}>
      {children}
    </a>
  )
  return { NavLink }
})

import Layout from './Layout'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Layout', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: { username: 'admin', permissions: ['can_read_church'] },
      logout: mockLogout,
    })
  })

  it('renders children in main content', () => {
    render(<Layout><div>Page Content</div></Layout>)
    expect(screen.getByText('Page Content')).toBeInTheDocument()
  })

  it('renders the NKST brand name', () => {
    render(<Layout><div /></Layout>)
    expect(screen.getByText('NKST')).toBeInTheDocument()
    expect(screen.getByText(/Nongo u Kristu u ken Sudan hen Tiv/)).toBeInTheDocument()
  })

  it('renders sidebar nav links', () => {
    render(<Layout><div /></Layout>)
    expect(screen.getByText('auth.logout')).toBeInTheDocument()
  })

  it('renders the user username in header', () => {
    render(<Layout><div /></Layout>)
    expect(screen.getByText('admin')).toBeInTheDocument()
  })

  it('calls logout when logout button is clicked', () => {
    render(<Layout><div /></Layout>)
    fireEvent.click(screen.getByText('auth.logout'))
    expect(mockLogout).toHaveBeenCalled()
  })

  it('shows avatar with first letter of username', () => {
    render(<Layout><div /></Layout>)
    expect(screen.getByText('A')).toBeInTheDocument()
  })

  it('shows avatar fallback U when no username', () => {
    mockUseAuth.mockReturnValue({ user: null, logout: mockLogout })
    render(<Layout><div /></Layout>)
    expect(screen.getByText('U')).toBeInTheDocument()
  })

  it('toggles sidebar open on hamburger click', () => {
    const { container } = render(<Layout><div /></Layout>)
    const hamburger = screen.getByLabelText('Menu')
    fireEvent.click(hamburger)
    expect(container.querySelector('.sidebar-open')).toBeInTheDocument()
    expect(container.querySelector('.sidebar-overlay')).toBeInTheDocument()
  })

  it('filters nav items based on permissions', () => {
    mockUseAuth.mockReturnValue({
      user: { username: 'u', permissions: [] },
      logout: mockLogout,
    })
    render(<Layout><div /></Layout>)
    expect(screen.queryByText('nav.pastors')).not.toBeInTheDocument()
  })

  it('renders language selector', () => {
    render(<Layout><div /></Layout>)
    expect(screen.getByText('EN')).toBeInTheDocument()
  })
})
