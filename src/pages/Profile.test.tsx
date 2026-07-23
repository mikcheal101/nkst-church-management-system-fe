import { render, screen, waitFor, fireEvent } from '@testing-library/react'

const mockUser = { username: 'admin', phoneNumber: '08012345678', roles: ['ROLE_ADMIN'], permissions: [], churchId: '1' }

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    login: vi.fn(), logout: vi.fn(), loading: false,
  }),
  AuthProvider: ({ children }: any) => <>{children}</>,
}))
vi.mock('../shared/utils/swal', () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showConfirm: vi.fn().mockResolvedValue(true),
}))

const mockUpdateProfile = vi.fn().mockResolvedValue(undefined)
const mockChangePassword = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/useAuth', () => ({
  useUpdateProfile: () => ({ mutateAsync: mockUpdateProfile, isPending: false }),
  useChangePassword: () => ({ mutateAsync: mockChangePassword, isPending: false }),
}))

import Profile from './Profile'
import { showSuccessToast, showErrorToast } from '../shared/utils/swal'

beforeEach(() => {
  vi.clearAllMocks()
  mockUpdateProfile.mockResolvedValue(undefined)
  mockChangePassword.mockResolvedValue(undefined)
})

describe('Profile', () => {
  it('renders profile page with user info', () => {
    render(<Profile />)
    expect(screen.getByText('profile.title')).toBeInTheDocument()
    expect(screen.getByText('admin')).toBeInTheDocument()
  })

  it('shows personal info tab by default', () => {
    render(<Profile />)
    expect(screen.getByText('profile.tab.personalInfo')).toHaveClass('active')
    expect(screen.getByText('members.firstName')).toBeInTheDocument()
  })

  it('switches to security tab', async () => {
    render(<Profile />)
    fireEvent.click(screen.getByText('profile.tab.security'))
    expect(screen.getByText('profile.tab.security')).toHaveClass('active')
    expect(screen.getByText('profile.currentPassword')).toBeInTheDocument()
    expect(screen.getByText('profile.newPassword')).toBeInTheDocument()
    expect(screen.getByText('profile.confirmPassword')).toBeInTheDocument()
  })

  it('submits profile update successfully', async () => {
    render(<Profile />)
    const firstNameInput = document.querySelector('input[name="firstName"]') as HTMLInputElement
    fireEvent.change(firstNameInput, { target: { value: 'John', name: 'firstName' } })

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalled()
      expect(showSuccessToast).toHaveBeenCalledWith('profile.updateSuccess')
    })
  })

  it('shows error on profile update failure', async () => {
    mockUpdateProfile.mockRejectedValue(new Error('Update failed'))
    render(<Profile />)
    const firstNameInput = document.querySelector('input[name="firstName"]') as HTMLInputElement
    fireEvent.change(firstNameInput, { target: { value: 'John', name: 'firstName' } })

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Update failed')
    })
  })

  it('validates password mismatch', async () => {
    render(<Profile />)
    fireEvent.click(screen.getByText('profile.tab.security'))

    const pwInputs = document.querySelectorAll('input[type="password"]')
    fireEvent.change(pwInputs[0], { target: { value: 'oldpass123' } })
    fireEvent.change(pwInputs[1], { target: { value: 'newpass123' } })
    fireEvent.change(pwInputs[2], { target: { value: 'different123' } })

    fireEvent.submit(pwInputs[0].closest('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('validation.passwordMismatch')
    })
  })

  it('validates password minimum length', async () => {
    render(<Profile />)
    fireEvent.click(screen.getByText('profile.tab.security'))

    const pwInputs = document.querySelectorAll('input[type="password"]')
    fireEvent.change(pwInputs[0], { target: { value: 'oldpass123' } })
    fireEvent.change(pwInputs[1], { target: { value: 'short' } })
    fireEvent.change(pwInputs[2], { target: { value: 'short' } })

    fireEvent.submit(pwInputs[0].closest('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('validation.passwordMinLength')
    })
  })

  it('submits password change successfully', async () => {
    render(<Profile />)
    fireEvent.click(screen.getByText('profile.tab.security'))

    const pwInputs = document.querySelectorAll('input[type="password"]')
    fireEvent.change(pwInputs[0], { target: { value: 'oldpass123' } })
    fireEvent.change(pwInputs[1], { target: { value: 'newpass123' } })
    fireEvent.change(pwInputs[2], { target: { value: 'newpass123' } })

    fireEvent.submit(pwInputs[0].closest('form')!)
    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalled()
      expect(showSuccessToast).toHaveBeenCalledWith('profile.passwordChanged')
    })
  })
})
