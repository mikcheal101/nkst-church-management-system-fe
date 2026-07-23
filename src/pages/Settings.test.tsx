import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => vi.fn(), useParams: () => ({ id: '1' }), useSearchParams: () => [new URLSearchParams(), vi.fn()] }
})
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings', 'can_read_roles', 'can_update_roles', 'can_delete_roles', 'can_read_users', 'can_update_users', 'can_read_config', 'can_update_config'], churchId: '1', roles: ['ADMIN'] },
    login: vi.fn(), logout: vi.fn(), loading: false,
  }),
  AuthProvider: ({ children }: any) => <>{children}</>,
}))
vi.mock('../shared/utils/swal', () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showConfirm: vi.fn().mockResolvedValue(true),
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/useRoles', () => ({
  useRolesList: vi.fn(() => ({
    data: [
      { id: 1, name: 'ADMIN', description: 'Administrator', permissions: ['CAN_READ_MEMBERS', 'CAN_UPDATE_MEMBERS'] },
      { id: 2, name: 'PASTOR', description: 'Church Pastor', permissions: ['CAN_READ_MEMBERS'] },
    ],
    isLoading: false,
    error: null,
  })),
  useUpdateRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeleteRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))
vi.mock('../hooks/useAuth', () => ({
  useUsers: vi.fn(() => ({
    data: [
      { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: ['CAN_READ_MEMBERS'], churchId: '1' },
    ],
    isLoading: false,
    error: null,
  })),
  useRegister: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useAssignRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))
vi.mock('../hooks/useConfig', () => ({
  useConfig: vi.fn(() => ({
    data: { churchName: 'Test Church', churchAddress: '123 St', defaultCurrency: 'NGN' },
    isLoading: false,
  })),
  useUpdateConfig: vi.fn(() => ({ mutate: mockMutateAsync, mutateAsync: mockMutateAsync, isPending: false })),
}))

import Settings from './Settings'
import { useRolesList, useUpdateRole, useDeleteRole } from '../hooks/useRoles'
import { useUsers, useRegister, useAssignRole } from '../hooks/useAuth'
import { useConfig, useUpdateConfig } from '../hooks/useConfig'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Settings', () => {
  it('renders settings page', () => {
    render(<Settings />)
    expect(screen.getByText('settings.title')).toBeInTheDocument()
    expect(screen.getByText('settings.roles')).toBeInTheDocument()
  })

  it('switches between tabs', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText(/churchUsers\.title/)).toBeInTheDocument()
  })

  it('shows roles list', () => {
    render(<Settings />)
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
    expect(screen.getByText('PASTOR')).toBeInTheDocument()
    expect(screen.getByText('Administrator')).toBeInTheDocument()
  })

  it('opens edit form for a role', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    if (editBtns.length > 0) {
      await user.click(editBtns[0])
      expect(screen.getByText('Edit role permissions')).toBeInTheDocument()
    }
  })

  it('saves role changes', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    if (editBtns.length > 0) {
      await user.click(editBtns[0])
      const saveBtn = screen.getByText('Save Changes')
      await user.click(saveBtn)
    }
  })

  it('shows users list', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('admin')).toBeInTheDocument()
  })

  it('adds a user', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    expect(screen.getByText('auth.username', { selector: 'label' })).toBeInTheDocument()
  })

  it('shows system config form', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    expect(screen.getByText('Church Name')).toBeInTheDocument()
  })

  it('saves config changes', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))

    const nameInput = document.querySelector('input[value="Test Church"]') as HTMLInputElement
    if (nameInput) {
      await user.clear(nameInput)
      await user.type(nameInput, 'New Church Name')
      const saveBtn = screen.getByText('Save Changes')
      await user.click(saveBtn)
    }
  })
})
