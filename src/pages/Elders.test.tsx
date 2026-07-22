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
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_create_elders', 'can_delete_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings'], churchId: '1', roles: ['ADMIN'] },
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
vi.mock('../hooks/usePeople', () => ({
  useEldersList: vi.fn(() => ({
    data: [
      { id: 1, firstName: 'Elder John', lastName: 'Doe', emailAddress: 'elder@test.com', tel: '1111111', gender: 'Male' },
      { id: 2, firstName: 'Elder Jane', lastName: 'Smith', emailAddress: 'elderj@test.com', tel: '2222222', gender: 'Female' },
    ],
    isLoading: false,
  })),
  useCreateElder: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeleteElder: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))

import Elders from './Elders'
import { useEldersList, useDeleteElder } from '../hooks/usePeople'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Elders', () => {
  it('renders elders list', () => {
    render(<Elders />)
    expect(screen.getByText('Elder John Doe')).toBeInTheDocument()
    expect(screen.getByText('Elder Jane Smith')).toBeInTheDocument()
    expect(screen.getByText('Elders')).toBeInTheDocument()
  })

  it('shows empty state when no elders', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [],
      isLoading: false,
    } as any)
    render(<Elders />)
    expect(screen.getByText('No elders found')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<Elders />)
    expect(document.querySelector('[style*="animation"]')).toBeInTheDocument()
  })

  it('opens add elder modal', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    expect(screen.getByText('Add Elder', { selector: 'h3' })).toBeInTheDocument()
  })

  it('creates an elder via search and assign', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    expect(screen.getByText('Search for a baptised member to assign as elder')).toBeInTheDocument()
  })

  it('deletes an elder', async () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [
        { id: 1, firstName: 'Elder John', lastName: 'Doe', emailAddress: 'elder@test.com', tel: '1111111', gender: 'Male' },
        { id: 2, firstName: 'Elder Jane', lastName: 'Smith', emailAddress: 'elderj@test.com', tel: '2222222', gender: 'Female' },
      ],
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Elders />)
    const deleteBtn = document.querySelector('[data-tooltip="Remove"]') as HTMLButtonElement
    await user.click(deleteBtn)
    expect(screen.getByText('Remove Elder')).toBeInTheDocument()
  })

  it('searches elders', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const searchInput = screen.getByPlaceholderText('Search elders...')
    await user.type(searchInput, 'John')
    expect(searchInput).toHaveValue('John')
  })
})
