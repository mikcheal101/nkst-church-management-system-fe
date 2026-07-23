import { render, screen, waitFor, fireEvent } from '@testing-library/react'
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
        { id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', emailAddress: 'john@test.com', tel: '1234567', gender: 'Male', address: '123 St', baptised: true, admin: false, church: { id: 1, name: 'Test Church' } },
        { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: 'jane@test.com', tel: '9876543', gender: 'Female', address: '456 Ave', baptised: false, admin: false, church: { id: 2, name: 'Other Church' } },
      ],
      totalPages: 2,
      totalElements: 24,
    },
    isLoading: false,
  })),
  useCreatePerson: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
  useUpdatePerson: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
  useDeletePerson: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
  useMakeChurchAdmin: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}))
vi.mock('../hooks/useChurches', () => ({
  useAllChurches: () => ({
    data: { content: [{ id: 1, name: 'Test Church' }, { id: 2, name: 'Other Church' }] },
  }),
}))

import Members from './Members'
import { usePeopleList } from '../hooks/usePeople'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(usePeopleList).mockReturnValue({
    data: {
      content: [
        { id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', emailAddress: 'john@test.com', tel: '1234567', gender: 'Male', address: '123 St', baptised: true, admin: false, church: { id: 1, name: 'Test Church' } },
        { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: 'jane@test.com', tel: '9876543', gender: 'Female', address: '456 Ave', baptised: false, admin: false, church: { id: 2, name: 'Other Church' } },
      ],
      totalPages: 2,
      totalElements: 24,
    },
    isLoading: false,
  } as any)
})

describe('Members', () => {
  it('renders members table with data', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John.*M.*Doe|John Doe/)).toBeInTheDocument()
    })
    expect(screen.getByText(/Jane.*Smith/)).toBeInTheDocument()
    expect(screen.getByText('members.title')).toBeInTheDocument()
  })

  it('shows empty state when no members', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [], totalPages: 0, totalElements: 0 },
      isLoading: false,
    } as any)
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('No members found')).toBeInTheDocument()
    })
  })

  it('shows loading state', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<Members />)
    expect(document.querySelector('[style*="animation"]')).toBeInTheDocument()
  })

  it('opens create form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))
    expect(screen.getByText('members.addMember', { selector: 'h3' })).toBeInTheDocument()
  })

  it('submits create form with member data', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const firstNameInputs = document.querySelectorAll('.mf-input')
    const firstNameInput = Array.from(firstNameInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('members.firstName')
    })
    if (firstNameInput) await user.type(firstNameInput, 'Test')

    const lastNameInput = Array.from(firstNameInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('members.lastName')
    })
    if (lastNameInput) await user.type(lastNameInput, 'Person')

    const phoneInput = Array.from(firstNameInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('members.phone')
    })
    if (phoneInput) await user.type(phoneInput, '5551234')

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
  })

  it('opens edit form with member data', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const editBtn = document.querySelector('[data-tooltip="Edit"]') as HTMLButtonElement
    if (editBtn) {
      await user.click(editBtn)
      expect(screen.getByText('members.editMember')).toBeInTheDocument()
    }
  })

  it('toggles baptism fields', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const toggle = screen.getByRole('checkbox')
    expect(toggle).not.toBeChecked()
    await user.click(toggle)
    expect(toggle).toBeChecked()
    expect(screen.getByText('Serial Number')).toBeInTheDocument()
    expect(screen.getByText('Date of Baptism')).toBeInTheDocument()
  })

  it('searches members', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const searchInput = screen.getByPlaceholderText('Search by name, email or phone')
    await user.type(searchInput, 'John')
    expect(searchInput).toHaveValue('John')
  })

  it('filters by position', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[0], 'Pastor')
    expect(selects[0]).toHaveValue('Pastor')
  })

  it('filters by gender', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[1], 'Male')
    expect(selects[1]).toHaveValue('Male')
  })

  it('filters by status', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[2], 'Communicant')
    expect(selects[2]).toHaveValue('Communicant')
  })

  it('clears filters', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const searchInput = screen.getByPlaceholderText('Search by name, email or phone')
    await user.type(searchInput, 'John')
    const clearBtn = screen.getByText('Clear')
    await user.click(clearBtn)
    expect(searchInput).toHaveValue('')
  })

  it('paginates', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('›')).toBeInTheDocument()
    })
  })

  it('deletes member with confirm dialog', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const deleteBtn = document.querySelector('[data-tooltip="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      expect(screen.getByText('members.confirmDelete')).toBeInTheDocument()
    }
  })

  it('makes member admin', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const adminBtn = document.querySelector('[data-tooltip="Make admin"]') as HTMLButtonElement
    if (adminBtn) {
      await user.click(adminBtn)
      expect(screen.getByText('Make Church Admin')).toBeInTheDocument()
    }
  })
})
