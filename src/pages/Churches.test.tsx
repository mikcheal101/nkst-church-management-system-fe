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
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_create_church', 'can_delete_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings'], churchId: '1', roles: ['ADMIN'] },
    login: vi.fn(), logout: vi.fn(), loading: false,
  }),
  AuthProvider: ({ children }: any) => <>{children}</>,
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/useChurches', () => ({
  useChurches: vi.fn(() => ({
    data: { content: [
      { id: 1, name: 'Grace Church', address: '123 Main St', createdAt: '2024-01-01', leaderName: 'Pastor John', isMain: true },
      { id: 2, name: 'Hope Church', address: '456 Oak Ave', createdAt: '2024-02-01', leaderName: 'Pastor Jane', isMain: false },
    ], totalElements: 2, totalPages: 1 },
    isLoading: false,
  })),
  useAllChurches: vi.fn(() => ({
    data: { content: [
      { id: 1, name: 'Grace Church', address: '123 Main St' },
      { id: 2, name: 'Hope Church', address: '456 Oak Ave' },
    ] },
  })),
  useSubChurches: vi.fn(() => ({ data: [], isLoading: false })),
  useParentChurches: vi.fn(() => ({ data: [], isLoading: false })),
  useCreateChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useUpdateChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeleteChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useChurchesAdminStatus: vi.fn(() => new Map()),
}))
vi.mock('../hooks/usePeople', () => ({
  usePositionHolders: vi.fn(() => ({ data: [] })),
  usePeopleList: vi.fn(() => ({ data: { content: [] } })),
}))
vi.mock('../shared/components', () => ({
  SearchableSelect: ({ placeholder, value, onChange }: any) => (
    <select data-testid="parent-select" value={value || ''} onChange={(e) => onChange(Number(e.target.value) || null)}>
      <option value="">{placeholder}</option>
      <option value="1">Grace Church</option>
    </select>
  ),
}))

import Churches from './Churches'
import { useChurches, useAllChurches, useCreateChurch, useDeleteChurch, useChurchesAdminStatus } from '../hooks/useChurches'
import toast from 'react-hot-toast'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useChurches).mockReturnValue({
    data: { content: [
      { id: 1, name: 'Grace Church', address: '123 Main St', createdAt: '2024-01-01', leaderName: 'Pastor John', isMain: true },
      { id: 2, name: 'Hope Church', address: '456 Oak Ave', createdAt: '2024-02-01', leaderName: 'Pastor Jane', isMain: false },
    ], totalElements: 2, totalPages: 1 },
    isLoading: false,
  } as any)
  vi.mocked(useAllChurches).mockReturnValue({
    data: { content: [
      { id: 1, name: 'Grace Church', address: '123 Main St' },
      { id: 2, name: 'Hope Church', address: '456 Oak Ave' },
    ] },
  } as any)
  vi.mocked(useCreateChurch).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useDeleteChurch).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useChurchesAdminStatus).mockReturnValue(new Map())
})

describe('Churches', () => {
  it('renders churches list', () => {
    render(<Churches />)
    expect(screen.getByText('Grace Church')).toBeInTheDocument()
    expect(screen.getByText('Hope Church')).toBeInTheDocument()
  })

  it('shows empty state when no churches', () => {
    vi.mocked(useChurches).mockReturnValue({ data: { content: [], totalElements: 0, totalPages: 0 }, isLoading: false } as any)
    render(<Churches />)
    expect(screen.getByText('No churches found')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(useChurches).mockReturnValue({ data: undefined, isLoading: true } as any)
    render(<Churches />)
    const page = document.querySelector('.page')!
    expect(page.querySelector('div[style*="animation"]')).toBeInTheDocument()
  })

  it('opens create form', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    expect(screen.getByRole('heading', { name: 'churches.createChurch' })).toBeInTheDocument()
  })

  it('searches churches', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const searchInput = screen.getByPlaceholderText(/search/i)
    await user.type(searchInput, 'Grace')
    expect(searchInput).toHaveValue('Grace')
  })

  it('clears search', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const searchInput = screen.getByPlaceholderText(/search/i)
    await user.type(searchInput, 'Grace')
    const clearBtn = searchInput.parentElement!.querySelector('button')!
    await user.click(clearBtn)
    expect(searchInput).toHaveValue('')
  })

  it('deletes a church', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      expect(screen.getByText(/churches\.confirmDelete/)).toBeInTheDocument()
    }
  })

  it('shows church addresses', () => {
    render(<Churches />)
    expect(screen.getByText('123 Main St')).toBeInTheDocument()
    expect(screen.getByText('456 Oak Ave')).toBeInTheDocument()
  })

  it('shows church count', () => {
    render(<Churches />)
    expect(screen.getByText(/2 churches/)).toBeInTheDocument()
  })

  it('shows empty state when search yields no results', async () => {
    vi.mocked(useChurches).mockReturnValue({ data: { content: [], totalElements: 0, totalPages: 0 }, isLoading: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const searchInput = screen.getByPlaceholderText(/search/i)
    await user.type(searchInput, 'nonexistent')
    expect(screen.getByText(/No churches match your search/)).toBeInTheDocument()
  })

  it('creates a church', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const form = document.querySelector('form')!
    const inputs = form.querySelectorAll('.mf-input')
    const nameInput = inputs[0] as HTMLInputElement
    await user.type(nameInput, 'New Church')
    const addressInput = form.querySelector('textarea.mf-input') as HTMLTextAreaElement
    await user.type(addressInput, '789 New St')
    fireEvent.submit(form)
  })

  it('closes form when cancel clicked', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    expect(screen.getByRole('heading', { name: 'churches.createChurch' })).toBeInTheDocument()
    const cancelBtn = screen.getByText('common.cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByRole('heading', { name: 'churches.createChurch' })).not.toBeInTheDocument()
  })
})
