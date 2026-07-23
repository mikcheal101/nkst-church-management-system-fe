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
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings'], churchId: '1', roles: ['ADMIN'] },
    login: vi.fn(), logout: vi.fn(), loading: false,
  }),
  AuthProvider: ({ children }: any) => <>{children}</>,
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/usePeople', () => ({
  usePeopleList: vi.fn(() => ({
    data: {
      content: [
        { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', tel: '1234567', church: { id: 1, name: 'Grace Church' }, userId: 'u1', phoneNumber: '1234567' },
        { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', tel: '9876543', church: { id: 2, name: 'Hope Church' }, userId: null, phoneNumber: '9876543' },
      ],
      totalPages: 1,
      totalElements: 2,
    },
    isLoading: false,
  })),
}))
vi.mock('../hooks/useAuth', () => ({
  useUsers: vi.fn(() => ({
    data: [
      { id: 'u1', username: 'admin', roles: ['CHURCH_ADMIN'], status: 'active' },
    ],
    isLoading: false,
  })),
  useAssignRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useRevokeRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useRegister: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))

import Admins from './Admins'
import { usePeopleList } from '../hooks/usePeople'
import { useUsers, useAssignRole, useRevokeRole, useRegister } from '../hooks/useAuth'

beforeEach(() => {
  vi.resetAllMocks()
  mockMutateAsync.mockResolvedValue(undefined)
  vi.mocked(usePeopleList).mockReturnValue({
    data: {
      content: [
        { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', tel: '1234567', church: { id: 1, name: 'Grace Church' }, userId: 'u1', phoneNumber: '1234567' },
        { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', tel: '9876543', church: { id: 2, name: 'Hope Church' }, userId: null, phoneNumber: '9876543' },
      ],
      totalPages: 1,
      totalElements: 2,
    },
    isLoading: false,
  } as any)
  vi.mocked(useUsers).mockReturnValue({
    data: [
      { id: 'u1', username: 'admin', roles: ['CHURCH_ADMIN'], status: 'active' },
    ],
    isLoading: false,
  } as any)
  vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useRevokeRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useRegister).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
})

describe('Admins', () => {
  it('renders admin page with members', () => {
    render(<Admins />)
    expect(screen.getByText('Church Admins')).toBeInTheDocument()
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Jane Smith')).toBeInTheDocument()
  })

  it('shows empty state when no members', () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [], totalPages: 0, totalElements: 0 },
      isLoading: false,
    } as any)
    render(<Admins />)
    expect(screen.getByText('No members found')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<Admins />)
    expect(document.querySelector('[style*="animation"]')).toBeInTheDocument()
  })

  it('searches members', async () => {
    const user = userEvent.setup()
    render(<Admins />)
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.type(searchInput, 'John')
    expect(searchInput).toHaveValue('John')
  })

  it('creates account for member without one', async () => {
    const user = userEvent.setup()
    render(<Admins />)
    const createBtn = screen.getByText('Create Account')
    await user.click(createBtn)
    expect(screen.getByText('Create Auth Account')).toBeInTheDocument()
  })

  it('makes admin for member with account', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['MEMBER'], status: 'active' },
      ],
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Admins />)
    const makeAdminBtn = screen.getByText('Make Admin')
    await user.click(makeAdminBtn)
  })

  it('removes admin for admin member', async () => {
    const user = userEvent.setup()
    render(<Admins />)
    const removeBtn = screen.getByText('Remove Admin')
    await user.click(removeBtn)
  })
})
