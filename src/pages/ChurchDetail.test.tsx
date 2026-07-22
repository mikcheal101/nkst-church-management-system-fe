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
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_create_church', 'can_delete_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings'], churchId: '1', roles: ['ADMIN'] },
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
vi.mock('../hooks/useChurches', () => ({
  useChurch: vi.fn(() => ({
    data: {
      id: 1, name: 'Grace Church', address: '123 Main St',
      parentChurch: null, parentChurchId: null,
      pastors: [{ id: 1, name: 'Pastor John', phoneNumber: '1111111', email: 'pastor@test.com' }],
      elders: [{ id: 2, name: 'Elder Jane', phoneNumber: '2222222', email: 'elder@test.com' }],
      deacons: [],
    },
    isLoading: false,
  })),
  useUpdateChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useSubChurches: vi.fn(() => ({
    data: [{ id: 3, name: 'Branch Church', address: '789 Branch St' }],
  })),
}))
vi.mock('../hooks/usePeople', () => ({
  useChurchMembers: vi.fn(() => ({
    data: {
      content: [
        { id: 1, firstName: 'John', lastName: 'Doe', admin: true, church: { id: 1, name: 'Grace Church' } },
        { id: 2, firstName: 'Jane', lastName: 'Smith', admin: false, church: { id: 1, name: 'Grace Church' } },
      ],
    },
  })),
}))

import ChurchDetail from './ChurchDetail'
import { useChurch, useUpdateChurch } from '../hooks/useChurches'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ChurchDetail', () => {
  it('renders church details', () => {
    render(<ChurchDetail />)
    expect(screen.getByText('Grace Church')).toBeInTheDocument()
    expect(screen.getByText('123 Main St')).toBeInTheDocument()
    expect(screen.getByText('Admin: John Doe')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(useChurch).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<ChurchDetail />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows not found when church is null', () => {
    vi.mocked(useChurch).mockReturnValue({
      data: null,
      isLoading: false,
    } as any)
    render(<ChurchDetail />)
    expect(screen.getByText('churches.notFound')).toBeInTheDocument()
    expect(screen.getByText('common.back')).toBeInTheDocument()
  })

  it('shows pastors card', () => {
    render(<ChurchDetail />)
    expect(screen.getByText('Pastors')).toBeInTheDocument()
    expect(screen.getByText('Pastor John')).toBeInTheDocument()
  })

  it('shows elders card', () => {
    render(<ChurchDetail />)
    expect(screen.getByText('Elders')).toBeInTheDocument()
    expect(screen.getByText('Elder Jane')).toBeInTheDocument()
  })

  it('shows members card', () => {
    render(<ChurchDetail />)
    expect(screen.getByText('Members')).toBeInTheDocument()
  })

  it('navigates back to churches', async () => {
    const user = userEvent.setup()
    render(<ChurchDetail />)
    await user.click(screen.getByText('Churches'))
  })
})
