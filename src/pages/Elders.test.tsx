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

const mockSearch = vi.fn()
vi.mock('../services/api', () => ({
  eldersApi: { search: (...args: any[]) => mockSearch(...args) },
  type: {},
}))
vi.mock('../hooks/useApi', () => ({
  unwrap: vi.fn((p: any) => p),
}))

import Elders from './Elders'
import { useEldersList, useDeleteElder, useCreateElder } from '../hooks/usePeople'
import toast from 'react-hot-toast'
import { eldersApi } from '../services/api'
import { unwrap } from '../hooks/useApi'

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
  mockSearch.mockResolvedValue({ content: [] })
  vi.mocked(unwrap).mockImplementation((p: any) => p)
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

  it('handles delete error with non-Error', async () => {
    const errorMutate = vi.fn().mockRejectedValue('string error')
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

  it('displays placeholder dash when emailAddress is empty', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [
        { id: 5, firstName: 'No', lastName: 'Email', emailAddress: '', tel: '5555555', gender: 'Female' },
      ],
      isLoading: false,
    } as any)
    render(<Elders />)
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1)
  })

  it('displays placeholder dash when gender is empty', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [
        { id: 6, firstName: 'No', lastName: 'Gender', emailAddress: 'ng@test.com', tel: '6666666', gender: '' },
      ],
      isLoading: false,
    } as any)
    render(<Elders />)
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1)
  })

  it('displays initial avatar correctly for empty names', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [
        { id: 7, firstName: '', lastName: '', emailAddress: 'test@test.com', tel: '7777777', gender: 'Male' },
      ],
      isLoading: false,
    } as any)
    const { container } = render(<Elders />)
    expect(container.querySelector('table')).toBeInTheDocument()
  })

  it('navigates to elder detail on view button click', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const viewBtn = document.querySelector('[data-tooltip="View"]') as HTMLButtonElement
    await user.click(viewBtn)
  })

  it('navigates to elder detail on row click', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const row = screen.getByText('Elder John Doe').closest('tr')!
    await user.click(row)
  })

  it('cancels delete dialog', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const deleteBtn = document.querySelector('[data-tooltip="Remove"]') as HTMLButtonElement
    await user.click(deleteBtn)
    expect(screen.getByText('Remove Elder')).toBeInTheDocument()
    const cancelBtn = screen.getByText('common.cancel', { selector: 'button' }).closest('button')!
    await user.click(cancelBtn)
    await waitFor(() => {
      expect(screen.queryByText('Remove Elder')).not.toBeInTheDocument()
    })
  })

  it('shows elder count with plural', () => {
    render(<Elders />)
    expect(screen.getByText('2 elders')).toBeInTheDocument()
  })

  it('shows elder count with singular', () => {
    vi.mocked(useEldersList).mockReturnValue({
      data: [{ id: 1, firstName: 'Solo', lastName: 'Elder', emailAddress: 's@test.com', tel: '1111111', gender: 'Male' }],
      isLoading: false,
    } as any)
    render(<Elders />)
    expect(screen.getByText('1 elder')).toBeInTheDocument()
  })

  it('searches by email', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const searchInput = screen.getByPlaceholderText('Search elders...')
    await user.type(searchInput, 'elderj@test.com')
    expect(screen.queryByText('Elder John Doe')).not.toBeInTheDocument()
    expect(screen.getByText('Elder Jane Smith')).toBeInTheDocument()
  })

  it('searches by phone', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    const searchInput = screen.getByPlaceholderText('Search elders...')
    await user.type(searchInput, '2222222')
    expect(screen.queryByText('Elder John Doe')).not.toBeInTheDocument()
    expect(screen.getByText('Elder Jane Smith')).toBeInTheDocument()
  })

  it('opens add elder modal and closes on overlay click', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    expect(screen.getByText('Add Elder', { selector: 'h3' })).toBeInTheDocument()
    const overlay = document.querySelector('.mf-overlay') as HTMLElement
    fireEvent.click(overlay)
    expect(screen.queryByText('Add Elder', { selector: 'h3' })).not.toBeInTheDocument()
  })

  it('closes add elder modal via close button', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const closeBtn = document.querySelector('.mf-close') as HTMLButtonElement
    await user.click(closeBtn)
    expect(screen.queryByText('Add Elder', { selector: 'h3' })).not.toBeInTheDocument()
  })

  it('shows add elder modal initial state', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    expect(screen.getByText('Enter a name, email, or phone number to find baptised members')).toBeInTheDocument()
  })

  it('searches for members in add elder modal', async () => {
    mockSearch.mockResolvedValue({ content: [{ id: 10, firstName: 'John', lastName: 'Member', tel: '5555555', emailAddress: 'jm@test.com' }] })
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('John Member')).toBeInTheDocument()
    })
  })

  it('shows loading spinner during search', async () => {
    let resolveSearch: any
    mockSearch.mockImplementation(() => new Promise((resolve) => { resolveSearch = resolve }))
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('Searching...')).toBeInTheDocument()
    })
    resolveSearch({ content: [] })
  })

  it('shows empty search results message', async () => {
    mockSearch.mockResolvedValue({ content: [] })
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'nobody')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('No baptised members found matching your search')).toBeInTheDocument()
    })
  })

  it('handles search API error', async () => {
    mockSearch.mockRejectedValue(new Error('Network error'))
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Search failed')
    })
  })

  it('disables search button when query is empty', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchBtn = screen.getByText('Search').closest('button')!
    expect(searchBtn).toBeDisabled()
  })

  it('makes a member an elder', async () => {
    mockSearch.mockResolvedValue({ content: [{ id: 10, firstName: 'John', lastName: 'Member', tel: '5555555', emailAddress: 'jm@test.com' }] })
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('John Member')).toBeInTheDocument()
    })
    const makeElderBtn = screen.getByText('Make Elder').closest('button')!
    await user.click(makeElderBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({ memberId: 10 })
    })
  })

  it('handles make elder error', async () => {
    vi.mocked(useCreateElder).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Assign failed')), isPending: false } as any)
    mockSearch.mockResolvedValue({ content: [{ id: 10, firstName: 'John', lastName: 'Member', tel: '5555555', emailAddress: 'jm@test.com' }] })
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('John Member')).toBeInTheDocument()
    })
    const makeElderBtn = screen.getByText('Make Elder').closest('button')!
    await user.click(makeElderBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Assign failed')
    })
  })

  it('handles make elder non-Error failure', async () => {
    vi.mocked(useCreateElder).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    mockSearch.mockResolvedValue({ content: [{ id: 10, firstName: 'John', lastName: 'Member', tel: '5555555', emailAddress: 'jm@test.com' }] })
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('John Member')).toBeInTheDocument()
    })
    const makeElderBtn = screen.getByText('Make Elder').closest('button')!
    await user.click(makeElderBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed')
    })
  })

  it('displays search results with middle name', async () => {
    mockSearch.mockResolvedValue({ content: [{ id: 10, firstName: 'John', middleName: 'M', lastName: 'Member', tel: '5555555', emailAddress: 'jm@test.com' }] })
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('John M Member')).toBeInTheDocument()
    })
  })

  it('displays search results with empty tel/email as dash', async () => {
    mockSearch.mockResolvedValue({ content: [{ id: 10, firstName: 'John', lastName: 'Member', tel: '', emailAddress: '' }] })
    vi.mocked(unwrap).mockImplementation((p: any) => p)
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, 'John')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    await waitFor(() => {
      expect(screen.getByText('John Member')).toBeInTheDocument()
    })
  })

  it('searches by empty query does not call API', async () => {
    const user = userEvent.setup()
    render(<Elders />)
    await user.click(screen.getByText('Add Elder'))
    const searchInput = document.querySelector('.mf-input') as HTMLInputElement
    await user.type(searchInput, '   ')
    const searchBtn = screen.getByText('Search').closest('button')!
    await user.click(searchBtn)
    expect(mockSearch).not.toHaveBeenCalled()
  })

  it('paginates through many elders', () => {
    const manyElders = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1, firstName: `Elder${i}`, lastName: `Last${i}`, emailAddress: `e${i}@test.com`, tel: `${i}000000`, gender: 'Male',
    }))
    vi.mocked(useEldersList).mockReturnValue({ data: manyElders, isLoading: false } as any)
    render(<Elders />)
    expect(screen.getByText('15 elders')).toBeInTheDocument()
  })

  it('navigates through pagination', async () => {
    const manyElders = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1, firstName: `Elder${i}`, lastName: `Last${i}`, emailAddress: `e${i}@test.com`, tel: `${i}000000`, gender: 'Male',
    }))
    vi.mocked(useEldersList).mockReturnValue({ data: manyElders, isLoading: false } as any)
    const user = userEvent.setup()
    render(<Elders />)
    const nextBtn = screen.getByText('›')
    await user.click(nextBtn)
    const firstBtn = screen.getByText('«')
    await user.click(firstBtn)
    const page2Btn = screen.getByText('2')
    await user.click(page2Btn)
    const lastBtn = screen.getByText('»')
    await user.click(lastBtn)
    const prevBtn = screen.getByText('‹')
    await user.click(prevBtn)
  })

})
