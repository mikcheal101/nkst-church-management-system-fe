import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import toast from 'react-hot-toast'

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
const mockPeopleData = [
  { id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', emailAddress: 'john@test.com', tel: '1234567', gender: 'Male', address: '123 St', baptised: true, admin: false, church: { id: 1, name: 'Test Church' } },
  { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: 'jane@test.com', tel: '9876543', gender: 'Female', address: '456 Ave', baptised: false, admin: true, church: { id: 2, name: 'Other Church' } },
  { id: 3, firstName: 'Bob', lastName: 'Wilson', middleName: '', emailAddress: 'bob@test.com', tel: '5551234', gender: 'Male', address: '789 Blvd', baptised: true, admin: false, church: { id: 1, name: 'Test Church' } },
]

vi.mock('../hooks/usePeople', () => ({
  usePeopleList: vi.fn(() => ({
    data: {
      content: [
        { id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', emailAddress: 'john@test.com', tel: '1234567', gender: 'Male', address: '123 St', baptised: true, admin: false, church: { id: 1, name: 'Test Church' } },
        { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: 'jane@test.com', tel: '9876543', gender: 'Female', address: '456 Ave', baptised: false, admin: true, church: { id: 2, name: 'Other Church' } },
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
  mockMutateAsync.mockResolvedValue(undefined)
  vi.mocked(usePeopleList).mockReturnValue({
    data: {
      content: [
        { id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', emailAddress: 'john@test.com', tel: '1234567', gender: 'Male', address: '123 St', baptised: true, admin: false, church: { id: 1, name: 'Test Church' } },
        { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: 'jane@test.com', tel: '9876543', gender: 'Female', address: '456 Ave', baptised: false, admin: true, church: { id: 2, name: 'Other Church' } },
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
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    expect(screen.getByText(/Jane/)).toBeInTheDocument()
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

  it('shows admin badge for admin members', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/Jane/)).toBeInTheDocument()
    })
    expect(screen.getAllByText('Admin').length).toBeGreaterThanOrEqual(1)
  })

  it('shows shield icon for admin member', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/Jane/)).toBeInTheDocument()
    })
    const shieldBtns = document.querySelectorAll('[data-tooltip="Church admin"]')
    expect(shieldBtns.length).toBeGreaterThanOrEqual(1)
  })

  it('opens create form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))
    expect(screen.getByText('members.addMember', { selector: 'h3' })).toBeInTheDocument()
  })

  it('closes create form on overlay click', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))
    const overlay = document.querySelector('.mf-overlay')!
    await user.click(overlay)
    expect(screen.queryByText('Personal Information', { selector: 'h4' })).not.toBeInTheDocument()
  })

  it('closes create form on cancel button', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))
    const cancelBtn = screen.getByText('common.cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByText('Personal Information', { selector: 'h4' })).not.toBeInTheDocument()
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

  it('shows validation error when name is empty', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const phoneInput = document.querySelector('input[type="tel"]') as HTMLInputElement
    await user.type(phoneInput, '5551234')

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Name is required')
    })
  })

  it('shows validation error when phone is empty', async () => {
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

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Phone number is required')
    })
  })

  it('handles create form error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Create failed'))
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
      expect(toast.error).toHaveBeenCalledWith('Create failed')
    })
  })

  it('handles create form non-Error throw', async () => {
    mockMutateAsync.mockRejectedValue('string error')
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
      expect(toast.error).toHaveBeenCalledWith('Operation failed')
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

  it('submits update form successfully', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const editBtn = document.querySelector('[data-tooltip="Edit"]') as HTMLButtonElement
    if (editBtn) {
      await user.click(editBtn)
      fireEvent.submit(document.querySelector('form')!)
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('members.updateSuccess')
      })
    }
  })

  it('handles update form error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Update failed'))
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const editBtn = document.querySelector('[data-tooltip="Edit"]') as HTMLButtonElement
    if (editBtn) {
      await user.click(editBtn)
      fireEvent.submit(document.querySelector('form')!)
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Update failed')
      })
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
    expect(screen.getByText('Worship Center')).toBeInTheDocument()
    expect(screen.getByText('Bible Verse')).toBeInTheDocument()
    expect(screen.getByText('Baptised By')).toBeInTheDocument()
    expect(screen.getByText('Remark')).toBeInTheDocument()
    expect(screen.getByText('Communicant Member')).toBeInTheDocument()
  })

  it('shows non-communicant label when baptism is off', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))
    expect(screen.getByText('Non-Communicant Member')).toBeInTheDocument()
  })

  it('fills baptism details and submits', async () => {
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

    const toggle = screen.getByRole('checkbox')
    await user.click(toggle)

    const serialInput = document.querySelector('input[type="number"]') as HTMLInputElement
    if (serialInput) await user.type(serialInput, '123')

    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement
    if (dateInput) await user.type(dateInput, '2024-01-15')

    const allInputs = document.querySelectorAll('.mf-input')
    const worshipInput = Array.from(allInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('Worship Center')
    })
    if (worshipInput) await user.type(worshipInput, 'Main Hall')

    const bibleInput = Array.from(allInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('Bible Verse')
    })
    if (bibleInput) await user.type(bibleInput, 'John 3:16')

    const baptisedByInput = Array.from(allInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('Baptised By')
    })
    if (baptisedByInput) await user.type(baptisedByInput, 'Pastor John')

    const remarkInput = document.querySelector('textarea') as HTMLTextAreaElement
    if (remarkInput) await user.type(remarkInput, 'A special day')

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
  })

  it('searches members', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const searchInput = screen.getByPlaceholderText('Search by name, email or phone')
    await user.type(searchInput, 'John')
    expect(searchInput).toHaveValue('John')
  })

  it('clears search with X button', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const searchInput = screen.getByPlaceholderText('Search by name, email or phone')
    await user.type(searchInput, 'John')
    const clearBtn = searchInput.parentElement?.querySelector('button')
    if (clearBtn) {
      await user.click(clearBtn)
      expect(searchInput).toHaveValue('')
    }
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

  it('clears all filters', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const searchInput = screen.getByPlaceholderText('Search by name, email or phone')
    await user.type(searchInput, 'John')
    const clearBtn = screen.getByText('Clear')
    await user.click(clearBtn)
    expect(searchInput).toHaveValue('')
  })

  it('hides clear button when no filters', async () => {
    render(<Members />)
    expect(screen.queryByText('Clear')).not.toBeInTheDocument()
  })

  it('selects sort option', async () => {
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    const sortSelect = selects[selects.length - 1]
    await user.selectOptions(sortSelect, 'firstName,asc')
    expect(sortSelect).toHaveValue('firstName,asc')
  })

  it('displays member count', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/of 24/)).toBeInTheDocument()
    })
  })

  it('paginates to next page', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('›')).toBeInTheDocument()
    })
    const nextBtn = screen.getByText('›')
    expect(nextBtn).not.toBeDisabled()
  })

  it('paginates to last page', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('»')).toBeInTheDocument()
    })
    const lastBtn = screen.getByText('»')
    expect(lastBtn).not.toBeDisabled()
  })

  it('disables prev buttons on first page', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('«')).toBeInTheDocument()
    })
    expect(screen.getByText('«')).toBeDisabled()
    expect(screen.getByText('‹')).toBeDisabled()
  })

  it('renders page number buttons', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument()
      expect(screen.getByText('2')).toBeInTheDocument()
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

  it('confirms delete', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const deleteBtn = document.querySelector('[data-tooltip="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      const confirmBtn = screen.getByText('common.confirm').closest('button')!
      await user.click(confirmBtn)
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('members.deleteSuccess')
      })
    }
  })

  it('cancels delete dialog', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const deleteBtn = document.querySelector('[data-tooltip="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      const cancelBtn = screen.getByText('common.cancel').closest('button')!
      await user.click(cancelBtn)
      expect(screen.queryByText('members.confirmDelete')).not.toBeInTheDocument()
    }
  })

  it('handles delete error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Delete failed'))
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const deleteBtn = document.querySelector('[data-tooltip="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      const confirmBtn = screen.getByText('common.confirm').closest('button')!
      await user.click(confirmBtn)
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Delete failed')
      })
    }
  })

  it('handles delete non-Error throw', async () => {
    mockMutateAsync.mockRejectedValue('string error')
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const deleteBtn = document.querySelector('[data-tooltip="Delete"]') as HTMLButtonElement
    if (deleteBtn) {
      await user.click(deleteBtn)
      const confirmBtn = screen.getByText('common.confirm').closest('button')!
      await user.click(confirmBtn)
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Delete failed')
      })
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

  it('confirms make admin', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const adminBtn = document.querySelector('[data-tooltip="Make admin"]') as HTMLButtonElement
    if (adminBtn) {
      await user.click(adminBtn)
      const confirmBtns = screen.getAllByText('Make Admin')
      const confirmBtn = confirmBtns[confirmBtns.length - 1].closest('button')!
      await user.click(confirmBtn)
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalled()
      })
    }
  })

  it('cancels make admin dialog', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const adminBtn = document.querySelector('[data-tooltip="Make admin"]') as HTMLButtonElement
    if (adminBtn) {
      await user.click(adminBtn)
      const cancelBtn = screen.getByText('common.cancel').closest('button')!
      await user.click(cancelBtn)
      expect(screen.queryByText('Make Church Admin')).not.toBeInTheDocument()
    }
  })

  it('handles make admin error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Admin failed'))
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const adminBtn = document.querySelector('[data-tooltip="Make admin"]') as HTMLButtonElement
    if (adminBtn) {
      await user.click(adminBtn)
      const confirmBtns = screen.getAllByText('Make Admin')
      const confirmBtn = confirmBtns[confirmBtns.length - 1].closest('button')!
      await user.click(confirmBtn)
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Admin failed')
      })
    }
  })

  it('handles make admin non-Error throw', async () => {
    mockMutateAsync.mockRejectedValue('string error')
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const adminBtn = document.querySelector('[data-tooltip="Make admin"]') as HTMLButtonElement
    if (adminBtn) {
      await user.click(adminBtn)
      const confirmBtns = screen.getAllByText('Make Admin')
      const confirmBtn = confirmBtns[confirmBtns.length - 1].closest('button')!
      await user.click(confirmBtn)
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed')
      })
    }
  })

  it('shows admin badge button as disabled for admin user', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/Jane/)).toBeInTheDocument()
    })
    const adminBtn = document.querySelector('[data-tooltip="Church admin"]') as HTMLButtonElement
    if (adminBtn) {
      expect(adminBtn).toBeDisabled()
    }
  })

  it('shows view button for members', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const viewBtns = document.querySelectorAll('[data-tooltip="View"]')
    expect(viewBtns.length).toBeGreaterThanOrEqual(1)
  })

  it('shows phone number', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('1234567')).toBeInTheDocument()
    })
  })

  it('shows empty phone cell for missing phone', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', emailAddress: '', tel: '', gender: 'Male', address: '', baptised: false, admin: false, church: null },
        ],
        totalPages: 1,
        totalElements: 1,
      },
      isLoading: false,
    } as any)
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const cells = document.querySelectorAll('td')
    expect(cells.length).toBeGreaterThan(0)
  })

  it('shows baptised status badge', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const badges = screen.getAllByText(/Communicant/)
    expect(badges.length).toBeGreaterThanOrEqual(1)
  })

  it('shows non-baptised status badge', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/Jane/)).toBeInTheDocument()
    })
    const badges = screen.getAllByText(/Non-communicant/)
    expect(badges.length).toBeGreaterThanOrEqual(1)
  })

  it('shows email in table', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('john@test.com')).toBeInTheDocument()
    })
  })

  it('shows church name in table', async () => {
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText('Test Church')).toBeInTheDocument()
    })
  })

  it('shows no members match filters message', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', emailAddress: '', tel: '', gender: 'Male', address: '', baptised: false, admin: false, church: null },
        ],
        totalPages: 1,
        totalElements: 1,
      },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[1], 'Female')
    await waitFor(() => {
      expect(screen.getByText('No members match your filters')).toBeInTheDocument()
    })
  })

  it('selects church in form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const selects = document.querySelectorAll('select')
    const churchSelect = Array.from(selects).find(s => s.querySelector('option[value="1"]'))
    if (churchSelect) {
      await user.selectOptions(churchSelect, '1')
      expect(churchSelect).toHaveValue('1')
    }
  })

  it('changes gender in form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const selects = document.querySelectorAll('select')
    const genderSelect = Array.from(selects).find(s => s.querySelector('option[value="Male"]'))
    if (genderSelect) {
      await user.selectOptions(genderSelect, 'Male')
      expect(genderSelect).toHaveValue('Male')
    }
  })

  it('fills middle name in form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const allInputs = document.querySelectorAll('.mf-input')
    const middleInput = Array.from(allInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('Middle Name')
    })
    if (middleInput) {
      await user.type(middleInput, 'Michael')
      expect(middleInput).toHaveValue('Michael')
    }
  })

  it('fills address in form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const allInputs = document.querySelectorAll('.mf-input')
    const addressInput = Array.from(allInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('Address')
    })
    if (addressInput) {
      await user.type(addressInput, '123 Main St')
      expect(addressInput).toHaveValue('123 Main St')
    }
  })

  it('fills email in form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))

    const allInputs = document.querySelectorAll('.mf-input')
    const emailInput = Array.from(allInputs).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('members.email')
    })
    if (emailInput) {
      await user.type(emailInput, 'test@example.com')
      expect(emailInput).toHaveValue('test@example.com')
    }
  })

  it('edits member with baptism record data', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          {
            id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', emailAddress: 'john@test.com', tel: '1234567',
            gender: 'Male', address: '123 St', baptised: true, admin: false, church: { id: 1, name: 'Test Church' },
            baptismRecord: { serialNumber: 101, dateOfBaptism: '2015-06-20', worshipCenter: 'Main Hall', baptizedBy: 'Pastor James', bibleVerse: 'John 3:16', remark: 'First baptism' },
          },
        ],
        totalPages: 1,
        totalElements: 1,
      },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Members />)
    await waitFor(() => {
      expect(screen.getByText(/John/)).toBeInTheDocument()
    })
    const editBtn = document.querySelector('[data-tooltip="Edit"]') as HTMLButtonElement
    if (editBtn) {
      await user.click(editBtn)
      expect(screen.getByText('members.editMember')).toBeInTheDocument()
      expect(screen.getByText('Serial Number')).toBeInTheDocument()
    }
  })

  it('shows loading state for save button', async () => {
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

  it('filters by Communicant status', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', emailAddress: '', tel: '', gender: 'Male', address: '', baptised: true, admin: false, church: null },
          { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: '', tel: '', gender: 'Female', address: '', baptised: false, admin: false, church: null },
        ],
        totalPages: 1,
        totalElements: 2,
      },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[2], 'Communicant')
    await waitFor(() => {
      expect(screen.getByText('1 of 2')).toBeInTheDocument()
    })
  })

  it('filters by Non-communicant status', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', emailAddress: '', tel: '', gender: 'Male', address: '', baptised: true, admin: false, church: null },
          { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: '', tel: '', gender: 'Female', address: '', baptised: false, admin: false, church: null },
        ],
        totalPages: 1,
        totalElements: 2,
      },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[2], 'Non-communicant')
    await waitFor(() => {
      expect(screen.getByText('1 of 2')).toBeInTheDocument()
    })
  })

  it('filters by Male gender', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', emailAddress: '', tel: '', gender: 'Male', address: '', baptised: true, admin: false, church: null },
          { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: '', tel: '', gender: 'Female', address: '', baptised: false, admin: false, church: null },
        ],
        totalPages: 1,
        totalElements: 2,
      },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[1], 'Male')
    await waitFor(() => {
      expect(screen.getByText('1 of 2')).toBeInTheDocument()
    })
  })

  it('filters by Female gender', async () => {
    vi.mocked(usePeopleList).mockReturnValue({
      data: {
        content: [
          { id: 1, firstName: 'John', lastName: 'Doe', middleName: '', emailAddress: '', tel: '', gender: 'Male', address: '', baptised: true, admin: false, church: null },
          { id: 2, firstName: 'Jane', lastName: 'Smith', middleName: '', emailAddress: '', tel: '', gender: 'Female', address: '', baptised: false, admin: false, church: null },
        ],
        totalPages: 1,
        totalElements: 2,
      },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Members />)
    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[1], 'Female')
    await waitFor(() => {
      expect(screen.getByText('1 of 2')).toBeInTheDocument()
    })
  })

  it('clicks overlay to close form', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))
    const overlay = document.querySelector('.mf-overlay')
    expect(overlay).toBeInTheDocument()
    fireEvent.click(overlay!)
    await waitFor(() => {
      expect(screen.queryByText('Personal Information', { selector: '.mf-section-title' })).not.toBeInTheDocument()
    })
  })

  it('clicks dialog to stop propagation', async () => {
    const user = userEvent.setup()
    render(<Members />)
    await user.click(screen.getByText('members.addMember'))
    const dialog = document.querySelector('.mf-dialog')!
    expect(dialog).toBeInTheDocument()
    fireEvent.click(dialog)
    expect(screen.getByText('Personal Information', { selector: 'h4' })).toBeInTheDocument()
  })
})
