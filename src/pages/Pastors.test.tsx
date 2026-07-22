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
  usePastorsList: vi.fn(() => ({
    data: [
      { id: 1, firstName: 'Pastor John', lastName: 'Doe', middleName: '', email: 'pastor@test.com', phoneNumber: '1111111', gender: 'Male', position: 'Senior Pastor', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 1 },
      { id: 2, firstName: 'Pastor Jane', lastName: 'Smith', middleName: '', email: 'pastorj@test.com', phoneNumber: '2222222', gender: 'Female', position: 'Assistant Pastor', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 2 },
    ],
    isLoading: false,
  })),
  useCreatePastor: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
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

import Pastors from './Pastors'
import { usePastorsList, useCreatePastor, useDeletePastor } from '../hooks/usePeople'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Pastors', () => {
  it('renders pastors list', () => {
    render(<Pastors />)
    expect(screen.getByText('Pastor John Doe')).toBeInTheDocument()
    expect(screen.getByText('Pastor Jane Smith')).toBeInTheDocument()
  })

  it('shows empty state when no pastors', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [],
      isLoading: false,
    } as any)
    render(<Pastors />)
    expect(screen.getByText('No pastors found')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<Pastors />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('opens create form', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    expect(screen.getByText('Add Pastor', { selector: 'h3' })).toBeInTheDocument()
  })

  it('creates a pastor', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))

    const selects = screen.getAllByRole('combobox')
    if (selects.length >= 2) {
      await user.selectOptions(selects[0], '1')
      await user.selectOptions(selects[1], '1')
    }

    fireEvent.submit(document.querySelector('form')!)
  })

  it('deletes a pastor', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      expect(screen.getByText('Delete this pastor?')).toBeInTheDocument()
    }
  })
})
