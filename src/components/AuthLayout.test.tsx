import { render, screen } from '@testing-library/react'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}))

import AuthLayout from './AuthLayout'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AuthLayout', () => {
  it('renders the NKST brand', () => {
    render(<AuthLayout title="Sign In"><div /></AuthLayout>)
    expect(screen.getByText('NKST')).toBeInTheDocument()
  })

  it('renders the full name subtitle', () => {
    render(<AuthLayout title="Sign In"><div /></AuthLayout>)
    expect(screen.getByText(/Nongo u Kristu u ken Sudan hen Tiv/)).toBeInTheDocument()
  })

  it('renders the title prop', () => {
    render(<AuthLayout title="Sign In"><div /></AuthLayout>)
    expect(screen.getByText('Sign In')).toBeInTheDocument()
  })

  it('renders children', () => {
    render(<AuthLayout title="Login"><form>Child Content</form></AuthLayout>)
    expect(screen.getByText('Child Content')).toBeInTheDocument()
  })

  it('renders the app subtitle', () => {
    render(<AuthLayout title="Login"><div /></AuthLayout>)
    expect(screen.getByText('app.subtitle')).toBeInTheDocument()
  })

  it('renders the cross icon', () => {
    const { container } = render(<AuthLayout title="Login"><div /></AuthLayout>)
    expect(container.querySelector('.auth-cross')).toBeInTheDocument()
  })
})
