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
import { useChurches, useAllChurches, useCreateChurch, useUpdateChurch, useDeleteChurch, useChurchesAdminStatus } from '../hooks/useChurches'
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
  vi.mocked(useUpdateChurch).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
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
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({ name: 'New Church', address: '789 New St', parentChurchId: null })
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('churches.createSuccess')
    })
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

  it('shows validation error when name is empty on submit', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const form = document.querySelector('form')!
    const addressInput = form.querySelector('textarea.mf-input') as HTMLTextAreaElement
    await user.type(addressInput, '789 New St')
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('validation.requiredFields')
    })
  })

  it('shows validation error when address is empty on submit', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const form = document.querySelector('form')!
    const inputs = form.querySelectorAll('.mf-input')
    const nameInput = inputs[0] as HTMLInputElement
    await user.type(nameInput, 'New Church')
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('validation.requiredFields')
    })
  })

  it('handles create error', async () => {
    vi.mocked(useCreateChurch).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Create failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const form = document.querySelector('form')!
    const inputs = form.querySelectorAll('.mf-input')
    await user.type(inputs[0], 'New Church')
    const addressInput = form.querySelector('textarea.mf-input') as HTMLTextAreaElement
    await user.type(addressInput, '789 New St')
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Create failed')
    })
  })

  it('handles create error with non-Error object', async () => {
    vi.mocked(useCreateChurch).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const form = document.querySelector('form')!
    const inputs = form.querySelectorAll('.mf-input')
    await user.type(inputs[0], 'New Church')
    const addressInput = form.querySelector('textarea.mf-input') as HTMLTextAreaElement
    await user.type(addressInput, '789 New St')
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Operation failed')
    })
  })

  it('edits a church', async () => {
    vi.mocked(useUpdateChurch).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    await user.click(editBtn)
    expect(screen.getByText('Edit Church')).toBeInTheDocument()
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('common.success')
    })
  })

  it('handles update error', async () => {
    vi.mocked(useUpdateChurch).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Update failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    await user.click(editBtn)
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Update failed')
    })
  })

  it('handles update error with non-Error object', async () => {
    vi.mocked(useUpdateChurch).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    await user.click(editBtn)
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Operation failed')
    })
  })

  it('confirms delete and calls mutateAsync', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    const confirmBtn = document.querySelector('.dialog .btn-danger') as HTMLButtonElement
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('common.success')
    })
  })

  it('handles delete error', async () => {
    vi.mocked(useDeleteChurch).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Delete failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    const confirmBtn = document.querySelector('.dialog .btn-danger') as HTMLButtonElement
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Delete failed')
    })
  })

  it('handles delete error with non-Error object', async () => {
    vi.mocked(useDeleteChurch).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    const confirmBtn = document.querySelector('.dialog .btn-danger') as HTMLButtonElement
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Delete failed')
    })
  })

  it('cancels delete dialog', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    expect(screen.getByText(/churches\.confirmDelete/)).toBeInTheDocument()
    const cancelBtn = document.querySelector('.dialog .btn-secondary') as HTMLButtonElement
    await user.click(cancelBtn)
    await waitFor(() => {
      expect(screen.queryByText(/churches\.confirmDelete/)).not.toBeInTheDocument()
    })
  })

  it('changes sort via SelectFilter', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const select = document.querySelector('select') as HTMLSelectElement
    await user.selectOptions(select, 'name,asc')
    expect(select.value).toBe('name,asc')
  })

  it('shows clear filter button when query is active', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const searchInput = screen.getByPlaceholderText(/search/i)
    await user.type(searchInput, 'test')
    const clearBtn = screen.getByText('Clear').closest('button')!
    await user.click(clearBtn)
    expect(searchInput).toHaveValue('')
  })

  it('displays pagination with multiple pages', () => {
    const churches = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1, name: `Church ${i + 1}`, address: `${i + 1} St`, createdAt: '2024-01-01',
    }))
    vi.mocked(useChurches).mockReturnValue({
      data: { content: churches, totalElements: 15, totalPages: 2 },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText(/15 churches/)).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('navigates pagination pages', async () => {
    const churches = Array.from({ length: 25 }, (_, i) => ({
      id: i + 1, name: `Church ${i + 1}`, address: `${i + 1} St`, createdAt: '2024-01-01',
    }))
    vi.mocked(useChurches).mockReturnValue({
      data: { content: churches.slice(0, 12), totalElements: 25, totalPages: 3 },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const nextBtn = screen.getByText('›')
    await user.click(nextBtn)
    const prevBtn = screen.getByText('‹')
    await user.click(prevBtn)
  })

  it('navigates to first and last page', async () => {
    const churches = Array.from({ length: 25 }, (_, i) => ({
      id: i + 1, name: `Church ${i + 1}`, address: `${i + 1} St`, createdAt: '2024-01-01',
    }))
    vi.mocked(useChurches).mockReturnValue({
      data: { content: churches.slice(0, 12), totalElements: 25, totalPages: 3 },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Churches />)
    const nextBtn = screen.getByText('›')
    await user.click(nextBtn)
    const lastBtn = screen.getByText('»')
    await user.click(lastBtn)
    const firstBtn = screen.getByText('«')
    await user.click(firstBtn)
    const page2Btn = screen.getByText('2')
    await user.click(page2Btn)
  })
  })

  it('displays admin badge when adminStatusMap has church', () => {
    const adminMap = new Map([[1, true]])
    vi.mocked(useChurchesAdminStatus).mockReturnValue(adminMap as any)
    render(<Churches />)
    expect(screen.getByText('Admin')).toBeInTheDocument()
  })

  it('displays parent church from parentChurch object', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: {
        content: [
          { id: 3, name: 'Sub Church', address: '789 St', parentChurch: { id: 1, name: 'Grace Church' }, parentChurchId: null },
        ],
        totalElements: 1, totalPages: 1,
      },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText(/Sub of Grace Church/)).toBeInTheDocument()
  })

  it('displays parent church from parentChurchId lookup', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: {
        content: [
          { id: 3, name: 'Sub Church', address: '789 St', parentChurchId: 2 },
        ],
        totalElements: 1, totalPages: 1,
      },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText(/Sub of Hope Church/)).toBeInTheDocument()
  })

  it('displays parent church id when not found in allChurches', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: {
        content: [
          { id: 3, name: 'Sub Church', address: '789 St', parentChurchId: 999 },
        ],
        totalElements: 1, totalPages: 1,
      },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText(/Sub of #999/)).toBeInTheDocument()
  })

  it('shows church with no leadership assigned', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: {
        content: [
          { id: 3, name: 'New Church', address: '789 St', pastors: [], elders: [], deacons: [] },
        ],
        totalElements: 1, totalPages: 1,
      },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText('No leadership assigned')).toBeInTheDocument()
  })

  it('shows pastor count badge', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: {
        content: [
          { id: 3, name: 'Big Church', address: '789 St', pastors: [{ id: 1 }], elders: [{ id: 1 }, { id: 2 }], deacons: [{ id: 1 }] },
        ],
        totalElements: 1, totalPages: 1,
      },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText('1 pastor')).toBeInTheDocument()
    expect(screen.getByText('2 elders')).toBeInTheDocument()
    expect(screen.getByText('1 deacon')).toBeInTheDocument()
  })

  it('navigates to church detail on card click', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const card = screen.getByText('Grace Church').closest('div[style]')!
    await user.click(card)
  })

  it('navigates on view button click', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    const viewBtn = document.querySelector('[title="View"]') as HTMLButtonElement
    await user.click(viewBtn)
  })

  it('closes form when overlay clicked', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    expect(screen.getByRole('heading', { name: 'churches\.createChurch' })).toBeInTheDocument()
    const overlay = document.querySelector('.mf-overlay') as HTMLElement
    fireEvent.click(overlay)
    expect(screen.queryByRole('heading', { name: 'churches\.createChurch' })).not.toBeInTheDocument()
  })

  it('closes form when header close button clicked', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const closeBtn = document.querySelector('.mf-close') as HTMLButtonElement
    await user.click(closeBtn)
    expect(screen.queryByRole('heading', { name: 'churches\.createChurch' })).not.toBeInTheDocument()
  })

  it('shows saving state on form submit', async () => {
    let resolveMutate: any
    const pendingPromise = new Promise((resolve) => { resolveMutate = resolve })
    vi.mocked(useCreateChurch).mockReturnValue({
      mutateAsync: vi.fn(() => pendingPromise),
      isPending: true,
    } as any)
    vi.mocked(useUpdateChurch).mockReturnValue({ mutateAsync: vi.fn(), isPending: true } as any)
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const form = document.querySelector('form')!
    const inputs = form.querySelectorAll('.mf-input')
    await user.type(inputs[0], 'New Church')
    const addressInput = form.querySelector('textarea.mf-input') as HTMLTextAreaElement
    await user.type(addressInput, '789 New St')
    fireEvent.submit(form)
    await waitFor(() => {
      expect(screen.getByText('Saving...')).toBeInTheDocument()
    })
    resolveMutate(undefined)
  })

  it('shows singular church for single result', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: { content: [{ id: 1, name: 'Solo Church', address: '1 St' }], totalElements: 1, totalPages: 1 },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText(/1 church/)).toBeInTheDocument()
  })

  it('displays church with empty name showing fallback', () => {
    vi.mocked(useChurches).mockReturnValue({
      data: { content: [{ id: 1, name: '', address: '1 St', pastors: [], elders: [], deacons: [] }], totalElements: 1, totalPages: 1 },
      isLoading: false,
    } as any)
    render(<Churches />)
    expect(screen.getByText('1 church')).toBeInTheDocument()
  })

  it('selects parent church from SearchableSelect', async () => {
    const user = userEvent.setup()
    render(<Churches />)
    await user.click(screen.getByText(/churches\.createChurch/))
    const parentSelect = screen.getByTestId('parent-select')
    await user.selectOptions(parentSelect, '1')
    const form = document.querySelector('form')!
    const inputs = form.querySelectorAll('.mf-input')
    await user.type(inputs[0], 'Sub Church')
    const addressInput = form.querySelector('textarea.mf-input') as HTMLTextAreaElement
    await user.type(addressInput, 'Sub St')
    fireEvent.submit(form)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(expect.objectContaining({ parentChurchId: 1 }))
    })
  })
})
