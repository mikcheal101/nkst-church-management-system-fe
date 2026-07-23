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
vi.mock('../hooks/useApi', () => ({
  unwrap: vi.fn().mockResolvedValue([]),
}))

import Elders from './Elders'
import { useEldersList, useDeleteElder, useCreateElder } from '../hooks/usePeople'
import toast from 'react-hot-toast'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useEldersList).mockReturnValue({
    data: [
      { id: 1, firstName: 'Elder John', lastName: 'Doe', emailAddress: 'elder@test.com', tel: '1111111', gender: 'Male' },
      { id: 2, firstName: 'Elder Jane', lastName: 'Smith', emailAddress: 'elderj@test.com', tel: '2222222', gender: 'Female' },
    ],
    isLoading: false,
  } as any)
  vi.mocked(useDeleteElder).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useCreateElder).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
})

describe('Elders', () => {
  it('renders elders list', () => {
    render(<Elders />)
    expect(screen.getByText('Elder John Doe')).toBeInTheDocument()
    expect(screen.getByText('Elder Jane Smith')).toBeInTheDocument()
    expect(screen.getByText('Elders')).toBeInTheDocument()
  })

  it('shows empty state when no elders', () => {
    vi.mocked(useEldersList).mockReturnValue({ data: [], isLoading: false } as any)
    render(<Elders />)
    expect(screen.getByText('No elders found')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(useEldersList).mockReturnValue({ data: undefined, isLoading: true } as any)
    render(<Elders />)
    expect(document.querySelector('[style*="animation"]')).toBeInTheDocument()
  })

  it('opens add elder modal', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    expect(screen.getByText('Add Elder', { selector: 'h3' })).toBeInTheDocument()
  })

  it('displays elder count', () => {
    render(<Elders />)
    expect(screen.getAllByText('Elder John Doe')).toHaveLength(1)
    expect(screen.getAllByText('Elder Jane Smith')).toHaveLength(1)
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

  it('filters by search and shows filtered count', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const searchInput = screen.getByPlaceholderText('Search elders...')
    await user.type(searchInput, 'John')
    expect(screen.getByText('Elder John Doe')).toBeInTheDocument()
    expect(screen.queryByText('Elder Jane Smith')).not.toBeInTheDocument()
  })

  it('clears search when clear button clicked', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const searchInput = screen.getByPlaceholderText('Search elders...')
    await user.type(searchInput, 'John')
    const clearBtn = searchInput.parentElement!.querySelector('button')!
    await user.click(clearBtn)
    expect(searchInput).toHaveValue('')
    expect(screen.getByText('Elder John Doe')).toBeInTheDocument()
    expect(screen.getByText('Elder Jane Smith')).toBeInTheDocument()
  })

  it('shows no matching elders message', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const searchInput = screen.getByPlaceholderText('Search elders...')
    await user.type(searchInput, 'nonexistent')
    expect(screen.getByText('No elders match your search')).toBeInTheDocument()
  })

  it('handles delete confirm and calls mutateAsync', async () => {
    vi.mocked(useDeleteElder).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
    vi.mocked(useEldersList).mockReturnValue({
      data: [
        { id: 1, firstName: 'Elder John', lastName: 'Doe', emailAddress: 'elder@test.com', tel: '1111111', gender: 'Male' },
      ],
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Elders />)
    const deleteBtn = document.querySelector('[data-tooltip="Remove"]') as HTMLButtonElement
    await user.click(deleteBtn)
    const confirmBtn = screen.getByText('Remove').closest('button')!
    await user.click(confirmBtn)
    expect(mockMutateAsync).toHaveBeenCalledWith('1')
    expect(toast.success).toHaveBeenCalledWith('Elder removed')
  })

  it('handles delete error', async () => {
    const errorMutate = vi.fn().mockRejectedValue(new Error('Delete failed'))
    vi.mocked(useDeleteElder).mockReturnValue({ mutateAsync: errorMutate, isPending: false } as any)
    vi.mocked(useEldersList).mockReturnValue({
      data: [{ id: 1, firstName: 'Elder John', lastName: 'Doe', emailAddress: 'elder@test.com', tel: '1111111', gender: 'Male' }],
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Elders />)
    const deleteBtn = document.querySelector('[data-tooltip="Remove"]') as HTMLButtonElement
    await user.click(deleteBtn)
    const confirmBtn = screen.getByText('Remove').closest('button')!
    await user.click(confirmBtn)
    expect(toast.error).toHaveBeenCalledWith('Delete failed')
  })

  it('shows elder middleName in full name', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [
        { id: 3, firstName: 'Bob', middleName: 'Middle', lastName: 'Tester', emailAddress: 'bob@test.com', tel: '3333333', gender: 'Male' },
      ],
      isLoading: false,
    } as any)
    render(<Elders />)
    expect(screen.getByText('Bob Middle Tester')).toBeInTheDocument()
  })

  it('displays placeholder dash when tel is empty', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [
        { id: 4, firstName: 'No', lastName: 'Phone', emailAddress: 'np@test.com', tel: '', gender: 'Male' },
      ],
      isLoading: false,
    } as any)
    render(<Elders />)
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1)
  })
})
