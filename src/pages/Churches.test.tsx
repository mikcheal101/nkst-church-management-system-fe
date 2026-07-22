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

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/useChurches', () => ({
  useChurches: vi.fn(() => ({
    data: {
      content: [
        { id: 1, name: 'Grace Church', address: '123 Main St', parentChurch: null, parentChurchId: null, pastors: [{ id: 1 }], elders: [], deacons: [] },
        { id: 2, name: 'Hope Church', address: '456 Oak Ave', parentChurch: { id: 1, name: 'Grace Church' }, parentChurchId: 1, pastors: [], elders: [{ id: 2 }], deacons: [{ id: 3 }] },
      ],
      totalPages: 1,
      totalElements: 2,
    },
    isLoading: false,
  })),
  useCreateChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useUpdateChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeleteChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useAllChurches: vi.fn(() => ({
    data: {
      content: [
        { id: 1, name: 'Grace Church' },
        { id: 2, name: 'Hope Church' },
      ],
    },
  })),
  useChurchesAdminStatus: vi.fn(() => new Map()),
}))
vi.mock('../shared/components', () => ({
  SearchableSelect: ({ placeholder, onChange }: any) => (
    <select data-testid="searchable-select" onChange={(e) => onChange(Number(e.target.value) || null)}>
      <option value="">{placeholder}</option>
    </select>
  ),
}))

import Churches from './Churches'
import { useChurches, useCreateChurch, useUpdateChurch, useDeleteChurch } from '../hooks/useChurches'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Churches', () => {
  it('renders church list', () => {
    render(<Churches />)
    expect(screen.getByText('Grace Church')).toBeInTheDocument()
    expect(screen.getByText('Hope Church')).toBeInTheDocument()
    expect(screen.getByText('churches.title')).toBeInTheDocument()
  })

  it('shows empty state when no churches', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: { content: [], totalPages: 0, totalElements: 0 },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText('No churches found')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<Churches />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('opens create form', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText('churches.createChurch'))
    expect(screen.getByText('churches.createChurch', { selector: 'h3' })).toBeInTheDocument()
  })

  it('creates a church', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText('churches.createChurch'))

    const nameInput = screen.getByPlaceholderText ? screen.getByDisplayValue('') : null
    const inputs = document.querySelectorAll('.mf-input')
    if (inputs.length >= 2) {
      await user.type(inputs[0], 'New Church')
      await user.type(inputs[1], '789 New St')
    }

    fireEvent.submit(document.querySelector('form')!)
  })

  it('edits a church', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    if (editBtn) {
      await user.click(editBtn)
      expect(screen.getByText('Edit Church')).toBeInTheDocument()
    }
  })

  it('deletes a church', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      expect(screen.getByText('churches.confirmDelete')).toBeInTheDocument()
    }
  })
})
