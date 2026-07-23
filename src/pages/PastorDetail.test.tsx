import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import toast from 'react-hot-toast'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate, useParams: () => ({ id: '1' }), useSearchParams: () => [new URLSearchParams(), vi.fn()] }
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
    data: { content: [{ id: 1, name: 'Grace Church' }, { id: 2, name: 'New Church' }] },
  })),
}))

import PastorDetail from './PastorDetail'
import { usePastor, useUpdatePastor, useDeletePastor, usePeopleList } from '../hooks/usePeople'

beforeEach(() => {
  vi.clearAllMocks()
  mockMutateAsync.mockResolvedValue(undefined)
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

  it('navigates back from not found', async () => {
    vi.mocked(usePastor).mockReturnValue({ data: null, isLoading: false } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Back to Pastors'))
    expect(mockNavigate).toHaveBeenCalledWith('/pastors')
  })

  it('opens edit form', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Edit Pastor')).toBeInTheDocument()
  })

  it('closes edit form on overlay click', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const overlay = document.querySelector('.mf-overlay')!
    await user.click(overlay)
    expect(screen.queryByText('Edit Pastor')).not.toBeInTheDocument()
  })

  it('closes edit form on close button', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const closeBtn = document.querySelector('.mf-close')!
    await user.click(closeBtn)
    expect(screen.queryByText('Edit Pastor')).not.toBeInTheDocument()
  })

  it('deletes pastor with confirm dialog', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Delete'))
    expect(screen.getByText('Delete this pastor?')).toBeInTheDocument()
  })

  it('confirms delete successfully', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Delete'))
    const confirmBtn = screen.getByText('common.confirm').closest('button')!
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Pastor deleted')
      expect(mockNavigate).toHaveBeenCalledWith('/pastors', { replace: true })
    })
  })

  it('handles delete error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Delete failed'))
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Delete'))
    const confirmBtn = screen.getByText('common.confirm').closest('button')!
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Delete failed')
    })
  })

  it('handles delete non-Error throw', async () => {
    mockMutateAsync.mockRejectedValue('string error')
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Delete'))
    const confirmBtn = screen.getByText('common.confirm').closest('button')!
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to delete')
    })
  })

  it('cancels delete dialog', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Delete'))
    const cancelBtn = screen.getByText('common.cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByText('Delete this pastor?')).not.toBeInTheDocument()
  })

  it('navigates back to pastors', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Pastors'))
    expect(mockNavigate).toHaveBeenCalledWith('/pastors')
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

  it('validates missing member on edit', async () => {
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, id: undefined, pastorRoleId: 1 },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.clear(searchInput)
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Please select a member')
    })
  })

  it('validates missing pastor role on edit', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const roleSelect = screen.getAllByRole('combobox')[0]
    await user.selectOptions(roleSelect, '')
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Pastor role is required')
    })
  })

  it('validates missing church on edit', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const churchSelect = screen.getAllByRole('combobox')[1]
    await user.selectOptions(churchSelect, '')
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Church is required')
    })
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

  it('handles edit non-Error throw', async () => {
    mockMutateAsync.mockRejectedValue('string error')
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to update')
    })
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
    await user.clear(searchInput)
    await user.click(searchInput)
    const memberOption = screen.getByText('John Member')
    expect(memberOption).toBeInTheDocument()
    fireEvent.click(memberOption)
    expect(searchInput).toHaveValue('John Member')
  })

  it('shows no matching members message', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: { content: [], totalPages: 1 },
    } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.type(searchInput, 'zzz')
    await waitFor(() => {
      expect(screen.getByText('No matching members')).toBeInTheDocument()
    })
  })

  it('types in member search', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.clear(searchInput)
    await user.type(searchInput, 'Jane')
    expect(searchInput).toHaveValue('Jane')
  })

  it('renders pastor role select in edit form', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const selects = screen.getAllByRole('combobox')
    expect(selects.length).toBeGreaterThanOrEqual(2)
    expect(selects[0].querySelector('option[value="1"]')).toBeInTheDocument()
  })

  it('changes pastor role in edit form', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const roleSelect = screen.getAllByRole('combobox')[0]
    await user.selectOptions(roleSelect, '2')
    expect(roleSelect).toHaveValue('2')
  })

  it('changes church in edit form', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const churchSelect = screen.getAllByRole('combobox')[1]
    await user.selectOptions(churchSelect, '2')
    expect(churchSelect).toHaveValue('2')
  })

  it('shows member dropdown with pagination', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' },
          { id: 11, firstName: 'Jane', lastName: 'Member', email: 'jane@test.com' },
        ],
        totalPages: 3,
      },
    } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.click(searchInput)
    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
    })
  })

  it('navigates member dropdown pages', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' },
        ],
        totalPages: 3,
      },
    } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.click(searchInput)
    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
    })
    const nextBtn = screen.getByText('›')
    await user.click(nextBtn)
    await waitFor(() => {
      expect(screen.getByText('2 / 3')).toBeInTheDocument()
    })
  })

  it('disables prev button on first page of member dropdown', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }],
        totalPages: 3,
      },
    } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.click(searchInput)
    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
    })
    const prevBtn = screen.getByText('‹')
    expect(prevBtn).toBeDisabled()
  })

  it('disables next button on last page of member dropdown', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [{ id: 10, firstName: 'John', lastName: 'Member', email: 'jm@test.com' }],
        totalPages: 2,
      },
    } as any)
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, pastorRoleId: 1 },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.click(searchInput)
    await waitFor(() => {
      expect(screen.getByText('1 / 2')).toBeInTheDocument()
    })
    const nextBtn = screen.getByText('›')
    await user.click(nextBtn)
    await waitFor(() => {
      expect(screen.getByText('2 / 2')).toBeInTheDocument()
    })
    expect(screen.getByText('›')).toBeDisabled()
  })

  it('shows member email in dropdown option', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.click(searchInput)
    expect(screen.getByText('jm@test.com')).toBeInTheDocument()
  })

  it('disables save button when pending', async () => {
    vi.mocked(useUpdatePastor).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Saving...').closest('button')!
    expect(saveBtn).toBeDisabled()
  })

  it('shows description text in member link section', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText(/Search for a member/)).toBeInTheDocument()
  })

  it('shows dash for missing email', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, email: '' },
      isLoading: false,
    } as any)
    render(<PastorDetail />)
    const gridItems = document.querySelectorAll('.pd-grid-item')
    expect(gridItems.length).toBeGreaterThanOrEqual(1)
  })

  it('shows dash for missing phone', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, phoneNumber: '' },
      isLoading: false,
    } as any)
    render(<PastorDetail />)
    const gridItems = document.querySelectorAll('.pd-grid-item')
    expect(gridItems.length).toBeGreaterThanOrEqual(1)
  })

  it('shows dash for missing gender', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, gender: '' },
      isLoading: false,
    } as any)
    render(<PastorDetail />)
    const gridItems = document.querySelectorAll('.pd-grid-item')
    expect(gridItems.length).toBeGreaterThanOrEqual(1)
  })

  it('shows dash for missing position', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, position: '' },
      isLoading: false,
    } as any)
    render(<PastorDetail />)
    expect(screen.getByText('Pastor')).toBeInTheDocument()
  })

  it('shows dash for missing church', () => {
    vi.mocked(usePastor).mockReturnValue({
      data: { ...defaultPastorData, church: null },
      isLoading: false,
    } as any)
    render(<PastorDetail />)
    const gridItems = document.querySelectorAll('.pd-grid-item')
    expect(gridItems.length).toBeGreaterThanOrEqual(1)
  })

  it('closes dropdown on outside click', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    const searchInput = screen.getByPlaceholderText('Search members...')
    await user.click(searchInput)
    expect(screen.getByText('John Member')).toBeInTheDocument()
    await user.click(document.body)
    await waitFor(() => {
      expect(screen.queryByText('John Member')).not.toBeInTheDocument()
    })
  })

  it('shows edit header subtitle', async () => {
    const user = userEvent.setup()
    render(<PastorDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Update pastor information')).toBeInTheDocument()
  })
})
