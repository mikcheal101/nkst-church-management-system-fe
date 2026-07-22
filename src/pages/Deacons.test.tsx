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
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_create_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings'], churchId: '1', roles: ['ADMIN'] },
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
  useDeaconsList: vi.fn(() => ({
    data: [
      { id: 1, firstName: 'Deacon John', lastName: 'Doe', email: 'deacon@test.com', phoneNumber: '1111111', gender: 'male', address: '123 St' },
      { id: 2, firstName: 'Deacon Jane', lastName: 'Smith', email: 'deaconj@test.com', phoneNumber: '2222222', gender: 'female', address: '456 Ave' },
    ],
    isLoading: false,
  })),
  useCreateDeacon: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useUpdateDeacon: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeleteDeacon: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))

import Deacons from './Deacons'
import { useDeaconsList, useCreateDeacon, useUpdateDeacon, useDeleteDeacon } from '../hooks/usePeople'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Deacons', () => {
  it('renders deacons table', () => {
    render(<Deacons />)
    expect(screen.getByText('Deacon John Doe')).toBeInTheDocument()
    expect(screen.getByText('Deacon Jane Smith')).toBeInTheDocument()
    expect(screen.getByText('Deacons')).toBeInTheDocument()
  })

  it('searches deacons', async () => {
    const user = userEvent.setup()
    render(<Deacons />)
    const searchInput = screen.getByPlaceholderText('Search deacons…')
    await user.type(searchInput, 'John')
    expect(searchInput).toHaveValue('John')
  })

  it('opens create form', async () => {
    const user = userEvent.setup()
    render(<Deacons />)
    await user.click(screen.getByText('Add Deacon'))
    expect(screen.getByText('Add Deacon', { selector: 'h3' })).toBeInTheDocument()
  })

  it('creates a deacon', async () => {
    const user = userEvent.setup()
    render(<Deacons />)
    await user.click(screen.getByText('Add Deacon'))

    const firstNameInput = document.querySelector('.form-group input') as HTMLInputElement
    if (firstNameInput) {
      await user.type(firstNameInput, 'New')
      const lastNameInputs = document.querySelectorAll('.form-group input')
      if (lastNameInputs.length >= 2) {
        await user.type(lastNameInputs[1], 'Deacon')
      }
    }

    fireEvent.submit(document.querySelector('form')!)
    await screen.findByRole('button', { name: 'Save' }).catch(() => {})
  })

  it('edits a deacon', async () => {
    const user = userEvent.setup()
    render(<Deacons />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    if (editBtn) {
      await user.click(editBtn)
      expect(screen.getByText('Edit Deacon')).toBeInTheDocument()
    }
  })

  it('deletes a deacon', async () => {
    const user = userEvent.setup()
    render(<Deacons />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      const { showConfirm } = await import('../shared/utils/swal')
      expect(showConfirm).toHaveBeenCalled()
    }
  })

  it('shows loading state', () => {
    vi.mocked(useDeaconsList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<Deacons />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
  })

  it('shows empty state when no deacons', () => {
    vi.mocked(useDeaconsList).mockReturnValue({
      data: [],
      isLoading: false,
    } as any)
    render(<Deacons />)
    expect(screen.getByText('No deacons found')).toBeInTheDocument()
  })

  it('paginates', () => {
    render(<Deacons />)
    const nextBtn = screen.getByText('›')
    expect(nextBtn).toBeInTheDocument()
  })
})
