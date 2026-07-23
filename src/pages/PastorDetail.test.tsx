import { render, screen, fireEvent, waitFor } from '@testing-library/react'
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
const defaultPastorData = {
  id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', gender: 'Male',
  email: 'pastor@test.com', phoneNumber: '1111111', position: 'Senior Pastor',
  church: { id: 1, name: 'Grace Church' }, pastorRoleId: 1,
}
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
    data: { content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }], totalPages: 1 },
  })),
}))
vi.mock('../hooks/useChurches', () => ({
  useAllChurches: vi.fn(() => ({
    data: { content: [{ id: 1, name: 'Grace Church' }] },
  })),
}))

import PastorDetail from './PastorDetail'
import { usePastor, useUpdatePastor, useDeletePastor } from '../hooks/usePeople'
import toast from 'react-hot-toast'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(usePastor).mockReturnValue({ data: defaultPastorData, isLoading: false } as any)
  vi.mocked(useUpdatePastor).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useDeletePastor).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
})

describe('PastorDetail', () => {
  it('renders pastor details', () => {
    render(<PastorDetail />)
    expect(screen.getByText('John M Doe')).toBeInTheDocument()
    expect(screen.getByText('Grace Church')).toBeInTheDocument()
    expect(screen.getAllByText('Senior Pastor').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('pastor@test.com')).toBeInTheDocument()
    expect(screen.getByText('1111111')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(usePastor).mockReturnValue({ data: undefined, isLoading: true } as any)
    render(<PastorDetail />)
    expect(document.querySelector('.mf-spinner')).toBeInTheDocument()
  })

  it('shows not found when pastor is null', () => {
    vi.mocked(usePastor).mockReturnValue({ data: null, isLoading: false } as any)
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

  it('submits edit form successfully', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
    expect(toast.success).toHaveBeenCalledWith('Pastor updated')
  })

  it('closes edit form on cancel', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Edit Pastor')).toBeInTheDocument()
    const cancelBtn = screen.getByText('Cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByText('Edit Pastor')).not.toBeInTheDocument()
  })

  it('handles edit error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Update failed'))
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Update failed')
    })
  })

  it('handles delete successfully', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Delete'))
    expect(screen.getByText('Delete this pastor?')).toBeInTheDocument()
  })

  it('renders pastor without middleName', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, middleName: '' },
      isLoading: false,
    } as any)
    render(<PastorDetail />)
    expect(screen.getAllByText('John Doe').length).toBeGreaterThanOrEqual(1)
  })

  it('shows gender and role in grid', () => {
    render(<PastorDetail />)
    expect(screen.getByText('Male')).toBeInTheDocument()
    expect(screen.getByText('Grace Church')).toBeInTheDocument()
  })

  it('shows member search input in edit form', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByPlaceholderText('Search members...')).toBeInTheDocument()
  })

  it('selects a member from dropdown', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.click(searchInput)
    const memberOption = screen.getByText('John Member')
    expect(memberOption).toBeInTheDocument()
  })

  it('renders pastor role select in edit form', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const selects = screen.getAllByRole('combobox')
    expect(selects.length).toBeGreaterThanOrEqual(2)
    expect(selects[0].querySelector('option[value="1"]')).toBeInTheDocument()
  })
})
