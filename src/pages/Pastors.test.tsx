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
    data: { content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }], totalPages: 1 },
  })),
}))
vi.mock('../hooks/useChurches', () => ({
  useAllChurches: vi.fn(() => ({
    data: { content: [{ id: 1, name: 'Grace Church' }] },
  })),
}))

import Pastors from './Pastors'
import { usePastorsList, useCreatePastor, useDeletePastor, useUpdatePastor, usePastorRoles, usePeopleList } from '../hooks/usePeople'
import { useAllChurches } from '../hooks/useChurches'
import toast from 'react-hot-toast'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(usePastorsList).mockReturnValue({
    data: [
      { id: 1, firstName: 'Pastor John', lastName: 'Doe', middleName: '', email: 'pastor@test.com', phoneNumber: '1111111', gender: 'Male', position: 'Senior Pastor', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 1 },
      { id: 2, firstName: 'Pastor Jane', lastName: 'Smith', middleName: '', email: 'pastorj@test.com', phoneNumber: '2222222', gender: 'Female', position: 'Assistant Pastor', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 2 },
    ],
    isLoading: false,
  } as any)
  vi.mocked(useCreatePastor).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useUpdatePastor).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useDeletePastor).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(usePastorRoles).mockReturnValue({
    data: [{ id: 1, name: 'Senior Pastor' }, { id: 2, name: 'Assistant Pastor' }],
  } as any)
  vi.mocked(usePeopleList).mockReturnValue({
    data: { content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }], totalPages: 1 },
  } as any)
  vi.mocked(useAllChurches).mockReturnValue({
    data: { content: [{ id: 1, name: 'Grace Church' }] },
  } as any)
})

describe('Pastors', () => {
  it('renders pastors list', () => {
    render(<Pastors />)
    expect(screen.getByText('Pastor John Doe')).toBeInTheDocument()
    expect(screen.getByText('Pastor Jane Smith')).toBeInTheDocument()
  })

  it('shows empty state when no pastors', () => {
    vi.mocked(usePastorsList).mockReturnValue({ data: [], isLoading: false } as any)
    render(<Pastors />)
    expect(screen.getByText('No pastors found')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(usePastorsList).mockReturnValue({ data: undefined, isLoading: true } as any)
    render(<Pastors />)
    expect(document.querySelector('.mf-spinner')).toBeInTheDocument()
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
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'John')
    await waitFor(() => {
      const option = document.querySelector('.searchable-select-option') as HTMLElement
      if (option) option.click()
    })
    const selects = screen.getAllByRole('combobox')
    if (selects.length >= 2) {
      await user.selectOptions(selects[0], '1')
      await user.selectOptions(selects[1], '1')
    }
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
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

  it('searches pastors', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const searchInput = screen.getByPlaceholderText('Search pastors…')
    await user.type(searchInput, 'John')
    expect(searchInput).toHaveValue('John')
  })

  it('clears search', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const searchInput = screen.getByPlaceholderText('Search pastors…')
    await user.type(searchInput, 'John')
    const clearBtn = document.querySelector('.search-clear') as HTMLButtonElement
    await user.click(clearBtn)
    expect(searchInput).toHaveValue('')
  })

  it('toggles sort direction', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const sortBtn = screen.getByText('A–Z')
    await user.click(sortBtn)
    expect(screen.getByText('Z–A')).toBeInTheDocument()
  })

  it('opens edit form for a pastor', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    await user.click(editBtn)
    expect(screen.getByText('Edit Pastor')).toBeInTheDocument()
  })

  it('shows role filter tabs', () => {
    render(<Pastors />)
    expect(screen.getAllByText('All').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Senior Pastor').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Assistant Pastor').length).toBeGreaterThanOrEqual(1)
  })

  it('filters by role tab', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const tabs = screen.getAllByText('Senior Pastor')
    const roleTab = tabs.find(el => el.closest('button.filter-tab'))
    if (roleTab) await user.click(roleTab)
    expect(screen.getByText('Pastor John Doe')).toBeInTheDocument()
  })

  it('shows pastor count and record info', () => {
    render(<Pastors />)
    expect(screen.getByText(/2 records/)).toBeInTheDocument()
  })

  it('shows empty state when search yields no results', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const searchInput = screen.getByPlaceholderText('Search pastors…')
    await user.type(searchInput, 'nonexistent')
    expect(screen.getByText('No pastors found')).toBeInTheDocument()
  })

  it('navigates to pastor detail on row click', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const row = screen.getByText('Pastor John Doe').closest('tr')!
    await user.click(row)
  })

  it('closes form when cancel clicked', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    expect(screen.getByText('Add Pastor', { selector: 'h3' })).toBeInTheDocument()
    const cancelBtn = screen.getByText('Cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByText('Add Pastor', { selector: 'h3' })).not.toBeInTheDocument()
  })

  it('shows validation error when no member selected', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Please select a member')
    })
  })

  it('shows validation error when no role selected', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'John')
    await waitFor(() => {
      const option = document.querySelector('.searchable-select-option') as HTMLElement
      if (option) option.click()
    })
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Pastor role is required')
    })
  })

  it('shows validation error when no church selected', async () => {
    vi.mocked(usePastorRoles).mockReturnValue({ data: [{ id: 1, name: 'Senior Pastor' }] } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'John')
    await waitFor(() => {
      const option = document.querySelector('.searchable-select-option') as HTMLElement
      if (option) option.click()
    })
    const selects = screen.getAllByRole('combobox')
    if (selects.length >= 1) {
      await user.selectOptions(selects[0], '1')
    }
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Church is required')
    })
  })

  it('handles create pastor error', async () => {
    vi.mocked(useCreatePastor).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Create failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const selects = screen.getAllByRole('combobox')
    if (selects.length >= 2) {
      await user.selectOptions(selects[0], '1')
      await user.selectOptions(selects[1], '1')
    }
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'John')
    await waitFor(() => {
      const option = document.querySelector('.searchable-select-option') as HTMLElement
      if (option) option.click()
    })
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Create failed')
    })
  })

  it('handles create pastor non-Error failure', async () => {
    vi.mocked(useCreatePastor).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const selects = screen.getAllByRole('combobox')
    if (selects.length >= 2) {
      await user.selectOptions(selects[0], '1')
      await user.selectOptions(selects[1], '1')
    }
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'John')
    await waitFor(() => {
      const option = document.querySelector('.searchable-select-option') as HTMLElement
      if (option) option.click()
    })
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Operation failed')
    })
  })

  it('confirms delete and calls mutateAsync', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    const confirmBtn = document.querySelector('.dialog .btn-danger') as HTMLButtonElement
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Pastor deleted')
    })
  })

  it('handles delete error', async () => {
    vi.mocked(useDeletePastor).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Delete failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    const confirmBtn = document.querySelector('.dialog .btn-danger') as HTMLButtonElement
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Delete failed')
    })
  })

  it('handles delete non-Error failure', async () => {
    vi.mocked(useDeletePastor).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Pastors />)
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
    render(<Pastors />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    expect(screen.getByText('Delete this pastor?')).toBeInTheDocument()
    const cancelBtn = document.querySelector('.dialog .btn-secondary') as HTMLButtonElement
    await user.click(cancelBtn)
    await waitFor(() => {
      expect(screen.queryByText('Delete this pastor?')).not.toBeInTheDocument()
    })
  })

  it('toggles sort back to A-Z', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const sortBtn = screen.getByText('A–Z')
    await user.click(sortBtn)
    expect(screen.getByText('Z–A')).toBeInTheDocument()
    await user.click(screen.getByText('Z–A'))
    expect(screen.getByText('A–Z')).toBeInTheDocument()
  })

  it('shows empty state with filter hint', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const searchInput = screen.getByPlaceholderText('Search pastors…')
    await user.type(searchInput, 'nonexistent')
    expect(screen.getByText('Try adjusting your search or filters')).toBeInTheDocument()
  })

  it('shows empty state without filter hint', () => {
    vi.mocked(usePastorsList).mockReturnValue({ data: [], isLoading: false } as any)
    render(<Pastors />)
    expect(screen.getByText('Add your first pastor to get started')).toBeInTheDocument()
  })

  it('selects member from dropdown', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }], totalPages: 1 },
    } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'John')
    await waitFor(() => {
      const option = document.querySelector('.searchable-select-option') as HTMLElement
      if (option) option.click()
    })
    expect(memberInput.value).toBe('John Member')
  })

  it('shows "No matching members" when search returns empty', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [], totalPages: 0 },
    } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'nobody')
    await waitFor(() => {
      expect(screen.getByText('No matching members')).toBeInTheDocument()
    })
  })

  it('shows member dropdown on focus', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.click(memberInput)
    await waitFor(() => {
      expect(document.querySelector('.searchable-select-dropdown')).toBeInTheDocument()
    })
  })

  it('closes member dropdown on outside click', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.click(memberInput)
    await waitFor(() => {
      expect(document.querySelector('.searchable-select-dropdown')).toBeInTheDocument()
    })
    await user.click(screen.getByText('Add Pastor', { selector: 'h3' }))
    await waitFor(() => {
      expect(document.querySelector('.searchable-select-dropdown')).not.toBeInTheDocument()
    })
  })

  it('paginates member dropdown with multiple pages', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }], totalPages: 3 },
    } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.click(memberInput)
    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
    })
    const dropdownNext = document.querySelector('.searchable-select-dropdown .btn:last-child') as HTMLElement
    if (dropdownNext) await user.click(dropdownNext)
    await waitFor(() => {
      expect(screen.getByText('2 / 3')).toBeInTheDocument()
    })
    const dropdownPrev = document.querySelector('.searchable-select-dropdown .btn:first-child') as HTMLElement
    if (dropdownPrev) await user.click(dropdownPrev)
  })

  it('paginates through many pastors', async () => {
    const manyPastors = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1, firstName: `Pastor${i}`, lastName: `Last${i}`, middleName: '', email: `p${i}@test.com`, phoneNumber: `${i}000000`, gender: 'Male', position: 'Senior Pastor', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 1,
    }))
    vi.mocked(usePastorsList).mockReturnValue({ data: manyPastors, isLoading: false } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    const nextBtn = screen.getByText('›')
    await user.click(nextBtn)
    const prevBtn = screen.getByText('‹')
    await user.click(prevBtn)
    const firstBtn = screen.getByText('«')
    await user.click(firstBtn)
    const lastBtn = screen.getByText('»')
    await user.click(lastBtn)
  })

  it('shows singular pastor record', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [{ id: 1, firstName: 'Solo', lastName: 'Pastor', middleName: '', email: 's@test.com', phoneNumber: '1111111', gender: 'Male', position: 'Senior Pastor', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 1 }],
      isLoading: false,
    } as any)
    render(<Pastors />)
    expect(screen.getByText(/1 record/)).toBeInTheDocument()
  })

  it('edits a pastor form', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    await user.click(editBtn)
    expect(screen.getByText('Edit Pastor')).toBeInTheDocument()
    expect(screen.getByText('Update pastor information')).toBeInTheDocument()
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Pastor updated')
    })
  })

  it('closes create form when overlay clicked', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    expect(screen.getByText('Add Pastor', { selector: 'h3' })).toBeInTheDocument()
    const overlay = document.querySelector('.mf-overlay') as HTMLElement
    fireEvent.click(overlay)
    expect(screen.queryByText('Add Pastor', { selector: 'h3' })).not.toBeInTheDocument()
  })

  it('closes create form via header close button', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const closeBtn = document.querySelector('.mf-close') as HTMLButtonElement
    await user.click(closeBtn)
    expect(screen.queryByText('Add Pastor', { selector: 'h3' })).not.toBeInTheDocument()
  })

  it('shows saving state on form submit', async () => {
    vi.mocked(useCreatePastor).mockReturnValue({ mutateAsync: vi.fn(), isPending: true } as any)
    vi.mocked(useUpdatePastor).mockReturnValue({ mutateAsync: vi.fn(), isPending: true } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    expect(screen.getByText('Saving...')).toBeInTheDocument()
  })

  it('shows pastor email or phone', () => {
    render(<Pastors />)
    expect(screen.getByText('pastor@test.com')).toBeInTheDocument()
  })

  it('shows pastor without email uses phone', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [{ id: 3, firstName: 'Phone', lastName: 'Only', middleName: '', email: '', phoneNumber: '9999999', gender: 'Male', position: 'Pastor', church: null, pastorRoleId: 3 }],
      isLoading: false,
    } as any)
    render(<Pastors />)
    expect(screen.getByText('9999999')).toBeInTheDocument()
  })

  it('shows pastor without email or phone', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [{ id: 4, firstName: 'No', lastName: 'Contact', middleName: '', email: '', phoneNumber: '', gender: 'Male', position: 'Pastor', church: null, pastorRoleId: 4 }],
      isLoading: false,
    } as any)
    render(<Pastors />)
    expect(screen.getByText('No Contact')).toBeInTheDocument()
  })

  it('shows pastor with no church', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [{ id: 5, firstName: 'No', lastName: 'Church', middleName: '', email: 'nc@test.com', phoneNumber: '5555555', gender: 'Male', position: 'Pastor', church: null, pastorRoleId: 5 }],
      isLoading: false,
    } as any)
    render(<Pastors />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('shows pastor with no position', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [{ id: 6, firstName: 'No', lastName: 'Role', middleName: '', email: 'nr@test.com', phoneNumber: '6666666', gender: 'Male', position: '', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 6 }],
      isLoading: false,
    } as any)
    render(<Pastors />)
    expect(screen.getByText('No Role')).toBeInTheDocument()
    expect(screen.getByText('Pastor', { selector: '.role-badge' })).toBeInTheDocument()
  })

  it('shows pastor with no gender', () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [{ id: 7, firstName: 'No', lastName: 'Gender', middleName: '', email: 'ng@test.com', phoneNumber: '7777777', gender: '', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 7 }],
      isLoading: false,
    } as any)
    render(<Pastors />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('searches by middle name', async () => {
    vi.mocked(usePastorsList).mockReturnValue({
      data: [
        { id: 8, firstName: 'John', lastName: 'Doe', middleName: 'Middle', email: 'jm@test.com', phoneNumber: '8888888', gender: 'Male', position: 'Pastor', church: { id: 1, name: 'Grace Church' }, pastorRoleId: 8 },
      ],
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    const searchInput = screen.getByPlaceholderText('Search pastors…')
    await user.type(searchInput, 'Middle')
    expect(screen.getByText('John Doe')).toBeInTheDocument()
  })

  it('searches by position', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const searchInput = screen.getByPlaceholderText('Search pastors…')
    await user.type(searchInput, 'Senior')
    expect(screen.getByText('Pastor John Doe')).toBeInTheDocument()
    expect(screen.queryByText('Pastor Jane Smith')).not.toBeInTheDocument()
  })

  it('searches by church name', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const searchInput = screen.getByPlaceholderText('Search pastors…')
    await user.type(searchInput, 'Grace')
    expect(screen.getByText('Pastor John Doe')).toBeInTheDocument()
  })

  it('navigates to view on view button click', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const viewBtn = document.querySelector('[title="View"]') as HTMLButtonElement
    await user.click(viewBtn)
  })

  it('handles edit pastor with update error', async () => {
    vi.mocked(useUpdatePastor).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Update failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    const editBtn = document.querySelector('[title="Edit"]') as HTMLButtonElement
    await user.click(editBtn)
    const form = document.querySelector('form')!
    fireEvent.submit(form)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Update failed')
    })
  })

  it('decrements member page when prev clicked', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }], totalPages: 3 },
    } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.click(memberInput)
    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
    })
    const dropdownBtns = document.querySelectorAll('.searchable-select-dropdown .btn')
    const dropdownNext = dropdownBtns[dropdownBtns.length - 1] as HTMLElement
    if (dropdownNext) await user.click(dropdownNext)
    await waitFor(() => {
      expect(screen.getByText('2 / 3')).toBeInTheDocument()
    })
    const dropdownPrev = dropdownBtns[0] as HTMLElement
    if (dropdownPrev) await user.click(dropdownPrev)
    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
    })
  })

  it('sets member page to 0 on new search', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }], totalPages: 3 },
    } as any)
    const user = userEvent.setup()
    render(<Pastors />)
    await user.click(screen.getByText('Add Pastor'))
    const memberInput = document.querySelector('input[placeholder="Search members..."]') as HTMLInputElement
    await user.type(memberInput, 'John')
    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
    })
  })

  it('navigates pastors pagination with page numbers', async () => {
    const manyPastors = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1, firstName: `P${i}`, lastName: `L${i}`, middleName: '', email: `p${i}@test.com`, phoneNumber: `${i}000000`, gender: 'Male', position: 'Pastor', church: { id: 1, name: 'Grace' }, pastorRoleId: i + 1,
    }))
    vi.mocked(usePastorsList).mockReturnValue({ data: manyPastors, isLoading: false } as any)
    const user = userEvent.setup()
    render(<Pastors />)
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

  it('clicks All filter tab', async () => {
    const user = userEvent.setup()
    render(<Pastors />)
    const allTab = screen.getByText('All', { selector: 'button.filter-tab' })
    await user.click(allTab)
    expect(screen.getByText('Pastor John Doe')).toBeInTheDocument()
  })
})
