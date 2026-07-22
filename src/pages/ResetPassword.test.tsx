import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ResetPassword from './ResetPassword'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useSearchParams: () => [new URLSearchParams(), vi.fn()],
    Link: ({ children, to }: any) => <a href={to}>{children}</a>,
  }
})

const mockMutateAsync = vi.fn()
vi.mock('../hooks/useAuth', () => ({
  useConfirmPasswordReset: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../components/AuthLayout', () => ({
  default: ({ title, children }: any) => <div data-testid="auth-layout"><h2>{title}</h2>{children}</div>,
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('ResetPassword', () => {
  it('renders all form fields', () => {
    render(<ResetPassword />)
    expect(screen.getByLabelText('auth.phoneNumber')).toBeInTheDocument()
    expect(screen.getByLabelText('auth.otpCode')).toBeInTheDocument()
    expect(screen.getByLabelText('auth.newPassword')).toBeInTheDocument()
    expect(screen.getByLabelText('auth.confirmNewPassword')).toBeInTheDocument()
    expect(screen.getByText('auth.resetPassword')).toBeInTheDocument()
  })

  it('shows error when required fields empty', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<ResetPassword />)

    await user.click(screen.getByText('auth.resetPassword'))

    expect(screen.getByText('validation.requiredFields')).toBeInTheDocument()
    expect(mockMutateAsync).not.toHaveBeenCalled()
  })

  it('shows error when password < 8 chars', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<ResetPassword />)

    await user.type(screen.getByLabelText('auth.phoneNumber'), '+2348012345678')
    await user.type(screen.getByLabelText('auth.otpCode'), '123456')
    await user.type(screen.getByLabelText('auth.newPassword'), 'short')
    await user.type(screen.getByLabelText('auth.confirmNewPassword'), 'short')
    await user.click(screen.getByText('auth.resetPassword'))

    expect(screen.getByText('validation.passwordMinLength')).toBeInTheDocument()
  })

  it('shows error when passwords don\'t match', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<ResetPassword />)

    await user.type(screen.getByLabelText('auth.phoneNumber'), '+2348012345678')
    await user.type(screen.getByLabelText('auth.otpCode'), '123456')
    await user.type(screen.getByLabelText('auth.newPassword'), 'longpassword')
    await user.type(screen.getByLabelText('auth.confirmNewPassword'), 'differentpwd')
    await user.click(screen.getByText('auth.resetPassword'))

    expect(screen.getByText('validation.passwordMismatch')).toBeInTheDocument()
  })

  it('calls mutation on valid submit', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockMutateAsync.mockResolvedValueOnce({})
    render(<ResetPassword />)

    await user.type(screen.getByLabelText('auth.phoneNumber'), '+2348012345678')
    await user.type(screen.getByLabelText('auth.otpCode'), '123456')
    await user.type(screen.getByLabelText('auth.newPassword'), 'newpassword')
    await user.type(screen.getByLabelText('auth.confirmNewPassword'), 'newpassword')
    await user.click(screen.getByText('auth.resetPassword'))

    expect(mockMutateAsync).toHaveBeenCalledWith({
      phoneNumber: '+2348012345678',
      otp: '123456',
      newPassword: 'newpassword',
    })
  })

  it('shows success message after reset', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockMutateAsync.mockResolvedValueOnce({})
    render(<ResetPassword />)

    await user.type(screen.getByLabelText('auth.phoneNumber'), '+2348012345678')
    await user.type(screen.getByLabelText('auth.otpCode'), '123456')
    await user.type(screen.getByLabelText('auth.newPassword'), 'newpassword')
    await user.type(screen.getByLabelText('auth.confirmNewPassword'), 'newpassword')
    await user.click(screen.getByText('auth.resetPassword'))

    await vi.waitFor(() => {
      expect(screen.getByText('auth.resetPasswordSuccess')).toBeInTheDocument()
    })
  })

  it('redirects to /login after delay', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockMutateAsync.mockResolvedValueOnce({})
    const assignSpy = vi.spyOn(window.location, 'assign').mockImplementation(() => {})
    render(<ResetPassword />)

    await user.type(screen.getByLabelText('auth.phoneNumber'), '+2348012345678')
    await user.type(screen.getByLabelText('auth.otpCode'), '123456')
    await user.type(screen.getByLabelText('auth.newPassword'), 'newpassword')
    await user.type(screen.getByLabelText('auth.confirmNewPassword'), 'newpassword')
    await user.click(screen.getByText('auth.resetPassword'))

    await vi.waitFor(() => {
      expect(screen.getByText('auth.resetPasswordSuccess')).toBeInTheDocument()
    })

    vi.advanceTimersByTime(2000)

    expect(assignSpy).toHaveBeenCalledWith('/login')
    assignSpy.mockRestore()
  })

  it('shows error on mutation failure', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockMutateAsync.mockRejectedValueOnce(new Error('Reset failed'))
    render(<ResetPassword />)

    await user.type(screen.getByLabelText('auth.phoneNumber'), '+2348012345678')
    await user.type(screen.getByLabelText('auth.otpCode'), '123456')
    await user.type(screen.getByLabelText('auth.newPassword'), 'newpassword')
    await user.type(screen.getByLabelText('auth.confirmNewPassword'), 'newpassword')
    await user.click(screen.getByText('auth.resetPassword'))

    await vi.waitFor(() => {
      expect(screen.getByText('Reset failed')).toBeInTheDocument()
    })
  })
})
