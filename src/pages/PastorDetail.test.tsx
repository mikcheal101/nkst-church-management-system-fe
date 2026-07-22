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
  usePastor: vi.fn(() => ({
    data: {
      id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', gender: 'Male',
      email: 'pastor@test.com', phoneNumber: '1111111', position: 'Senior Pastor',
      church: { id: 1, name: 'Grace Church' }, pastorRoleId: 1,
    },
    isLoading: false,
  })),
  useUpdatePastor: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeletePastor: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  usePastorRoles: vi.fn(() => ({
    data: [{ id: 1, name: 'Senior Pastor' }, { id: 2, name: 'Assistant Pastor' }],
  })),
  usePeopleList: vi.fn(() => ({
    data: { content: [{ id: 10, firstName: 'John', lastName: 'Member' }], totalPages: 1 },
  })),
}))
vi.mock('../hooks/useChurches', () => ({
  useAllChurches: vi.fn(() => ({
    data: { content: [{ id: 1, name: 'Grace Church' }] },
  })),
}))

import PastorDetail from './PastorDetail'
import { usePastor, useUpdatePastor, useDeletePastor } from '../hooks/usePeople'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('PastorDetail', () => {
  it('renders pastor details', () => {
    render(<PastorDetail />)
    expect(screen.getByText('John M Doe')).toBeInTheDocument()
    expect(screen.getByText('Grace Church')).toBeInTheDocument()
    expect(screen.getByText('Senior Pastor')).toBeInTheDocument()
    expect(screen.getByText('pastor@test.com')).toBeInTheDocument()
    expect(screen.getByText('1111111')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<PastorDetail />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows not found when pastor is null', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: null,
      isLoading: false,
    } as any)
    render(<PastorDetail />)
    expect(screen.getByText('Pastor not found')).toBeInTheDocument()
    expect(screen.getByText('Back to Pastors')).toBeInTheDocument()
  })

  it('opens edit form', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Edit Pastor')).toBeInTheDocument()
  })

  it('deletes pastor with confirm dialog', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Delete'))
    expect(screen.getByText('Delete this pastor?')).toBeInTheDocument()
  })

  it('navigates back to pastors', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Pastors'))
  })
})
