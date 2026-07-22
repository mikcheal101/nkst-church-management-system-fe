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
  usePerson: vi.fn(() => ({
    data: {
      id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', gender: 'Male',
      emailAddress: 'john@test.com', tel: '1234567', dateOfBirth: '1990-01-15', address: '123 St',
      baptised: true, isBaptised: true, admin: false, position: 'Member',
      church: { id: 1, name: 'Grace Church', address: '456 Church St' },
      baptismRecord: { serialNumber: 101, dateOfBaptism: '2015-06-20', worshipCenter: 'Main Hall', baptizedBy: 'Pastor James', bibleVerse: 'John 3:16', remark: 'First baptism' },
    },
    isLoading: false,
  })),
  useUpdatePerson: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeletePerson: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useMakeChurchAdmin: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))
vi.mock('../hooks/useChurches', () => ({
  useAllChurches: vi.fn(() => ({
    data: { content: [{ id: 1, name: 'Grace Church' }] },
  })),
}))

import PersonDetail from './PersonDetail'
import { usePerson, useUpdatePerson, useDeletePerson } from '../hooks/usePeople'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('PersonDetail', () => {
  it('renders person details', () => {
    render(<PersonDetail />)
    expect(screen.getByText('John M Doe')).toBeInTheDocument()
    expect(screen.getByText('Grace Church')).toBeInTheDocument()
    expect(screen.getByText('1234567')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(usePerson).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<PersonDetail />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows not found when person is null', () => {
    vi.mocked(usePerson).mockReturnValue({
      data: null,
      isLoading: false,
    } as any)
    render(<PersonDetail />)
    expect(screen.getByText('Member not found')).toBeInTheDocument()
    expect(screen.getByText('Back to Members')).toBeInTheDocument()
  })

  it('opens edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Edit Member')).toBeInTheDocument()
  })

  it('shows baptism record details', () => {
    render(<PersonDetail />)
    expect(screen.getByText('Communicant')).toBeInTheDocument()
    expect(screen.getByText('John 3:16')).toBeInTheDocument()
    expect(screen.getByText('Pastor James')).toBeInTheDocument()
  })

  it('deletes person with confirm dialog', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Delete'))
    expect(screen.getByText('Delete this member?')).toBeInTheDocument()
  })

  it('navigates back to members', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Members'))
  })
})
