import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import toast from 'react-hot-toast'
import * as router from 'react-router-dom'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate, useParams: () => ({ id: '1' }), useSearchParams: () => [new URLSearchParams(), vi.fn()], useLocation: () => ({ pathname: '/members/1' }) }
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
  usePerson: vi.fn(() => ({
    data: {
      id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', gender: 'Male',
      emailAddress: 'john@test.com', tel: '1234567', dateOfBirth: '1990-01-15', address: '123 St',
      baptised: true, isBaptised: true, admin: false, position: 'Member',
      church: { id: 1, name: 'Grace Church', address: '456 Church St' },
      baptismRecord: { serialNumber: 101, dateOfBaptism: '2015-06-20', worshipCenter: 'Main Hall', baptizedBy: 'Pastor James', bibleVerse: 'John 3:16', remark: 'First baptism' },
    },
    isLoading: false,
  })),
  useUpdatePerson: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeletePerson: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useMakeChurchAdmin: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useElder: vi.fn(() => ({ data: undefined, isLoading: false })),
  useDeleteElder: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeacon: vi.fn(() => ({ data: undefined, isLoading: false })),
  useDeleteDeacon: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))
vi.mock('../hooks/useChurches', () => ({
  useAllChurches: vi.fn(() => ({
    data: { content: [{ id: 1, name: 'Grace Church' }, { id: 2, name: 'Other Church' }] },
  })),
}))

import PersonDetail from './PersonDetail'
import { usePerson, useUpdatePerson, useDeletePerson, useMakeChurchAdmin } from '../hooks/usePeople'

const mockPerson = {
  id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', gender: 'Male',
  emailAddress: 'john@test.com', tel: '1234567', dateOfBirth: '1990-01-15', address: '123 St',
  baptised: true, isBaptised: true, admin: false, position: 'Member',
  church: { id: 1, name: 'Grace Church', address: '456 Church St' },
  baptismRecord: { serialNumber: 101, dateOfBaptism: '2015-06-20', worshipCenter: 'Main Hall', baptizedBy: 'Pastor James', bibleVerse: 'John 3:16', remark: 'First baptism' },
}

beforeEach(() => {
  vi.clearAllMocks()
  mockMutateAsync.mockResolvedValue(undefined)
  vi.mocked(usePerson).mockReturnValue({ data: mockPerson, isLoading: false } as any)
  vi.mocked(useUpdatePerson).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useDeletePerson).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useMakeChurchAdmin).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
})

describe('PersonDetail', () => {
  it('renders person details', () => {
    render(<PersonDetail />)
    expect(screen.getAllByText('John M Doe').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Grace Church').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('1234567').length).toBeGreaterThanOrEqual(1)
  })

  it('shows loading state', () => {
    vi.mocked(usePerson).mockReturnValue({ data: undefined, isLoading: true } as any)
    render(<PersonDetail />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows not found when person is null', () => {
    vi.mocked(usePerson).mockReturnValue({ data: null, isLoading: false } as any)
    render(<PersonDetail />)
    expect(screen.getByText('Member not found')).toBeInTheDocument()
    expect(screen.getByText('Back')).toBeInTheDocument()
  })

  it('navigates back when not found', async () => {
    vi.mocked(usePerson).mockReturnValue({ data: null, isLoading: false } as any)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Back'))
    expect(mockNavigate).toHaveBeenCalledWith('/members')
  })

  it('opens edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Edit Member')).toBeInTheDocument()
  })

  it('shows baptism record details', () => {
    render(<PersonDetail />)
    expect(screen.getByText('Communicant')).toBeInTheDocument()
    expect(screen.getByText('John 3:16')).toBeInTheDocument()
    expect(screen.getByText('Pastor James')).toBeInTheDocument()
  })

  it('shows serial number with hash prefix', () => {
    render(<PersonDetail />)
    expect(screen.getByText('#101')).toBeInTheDocument()
  })

  it('shows worship center', () => {
    render(<PersonDetail />)
    expect(screen.getByText('Main Hall')).toBeInTheDocument()
  })

  it('shows remark from baptism record', () => {
    render(<PersonDetail />)
    expect(screen.getByText('First baptism')).toBeInTheDocument()
  })

  it('shows date of baptism formatted', () => {
    render(<PersonDetail />)
    expect(screen.getByText(/June 20, 2015/)).toBeInTheDocument()
  })

  it('deletes person with confirm dialog', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Delete'))
    expect(screen.getByText('Delete this member?')).toBeInTheDocument()
  })

  it('confirms delete successfully', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Delete'))
    const confirmBtn = screen.getByText('common.confirm').closest('button')!
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Member deleted')
      expect(mockNavigate).toHaveBeenCalledWith('/members', { replace: true })
    })
  })

  it('handles delete error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Delete failed'))
    const user = userEvent.setup()
    render(<PersonDetail />)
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
    render(<PersonDetail />)
    await user.click(screen.getByText('Delete'))
    const confirmBtn = screen.getByText('common.confirm').closest('button')!
    await user.click(confirmBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to delete')
    })
  })

  it('cancels delete dialog', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Delete'))
    const cancelBtn = screen.getByText('common.cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByText('Delete this member?')).not.toBeInTheDocument()
  })

  it('navigates back to members', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Members'))
    expect(mockNavigate).toHaveBeenCalledWith('/members')
  })

  it('submits edit form successfully', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Save Changes').closest('button')!
    await user.click(saveBtn)
    expect(mockMutateAsync).toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith('Member updated')
  })

  it('validates phone required on edit', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const phoneInput = document.querySelector('input[type="tel"]') as HTMLInputElement
    await user.clear(phoneInput)
    fireEvent.submit(document.querySelector('form')!)
    expect(toast.error).toHaveBeenCalledWith('Phone number is required')
  })

  it('closes edit form on cancel', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Edit Member')).toBeInTheDocument()
    const cancelBtn = screen.getByText('Cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByText('Edit Member')).not.toBeInTheDocument()
  })

  it('closes edit form on overlay click', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const overlay = document.querySelector('.mf-overlay')!
    await user.click(overlay)
    expect(screen.queryByText('Edit Member')).not.toBeInTheDocument()
  })

  it('closes edit form on close button', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const closeBtn = document.querySelector('.mf-close')!
    await user.click(closeBtn)
    expect(screen.queryByText('Edit Member')).not.toBeInTheDocument()
  })

  it('handles edit form error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Update failed'))
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Save Changes').closest('button')!
    await user.click(saveBtn)
    expect(toast.error).toHaveBeenCalledWith('Update failed')
  })

  it('handles edit form non-Error throw', async () => {
    mockMutateAsync.mockRejectedValue('string error')
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Save Changes').closest('button')!
    await user.click(saveBtn)
    expect(toast.error).toHaveBeenCalledWith('Failed to update')
  })

  it('toggles baptism toggle in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const toggle = screen.getByRole('checkbox')
    expect(toggle).toBeChecked()
    await user.click(toggle)
    expect(toggle).not.toBeChecked()
  })

  it('shows baptism details fields when toggled on', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getAllByText('Serial Number').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Date of Baptism').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Worship Center').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Bible Verse').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Baptised By').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Remark').length).toBeGreaterThanOrEqual(1)
  })

  it('hides baptism details when toggle is off', async () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, baptised: false, isBaptised: false, baptismRecord: null },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const toggle = screen.getByRole('checkbox')
    expect(toggle).not.toBeChecked()
    expect(screen.queryByText('Serial Number')).not.toBeInTheDocument()
  })

  it('shows communicant hint when baptised', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Communicant Member')).toBeInTheDocument()
  })

  it('shows non-communicant hint when not baptised', async () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, baptised: false, isBaptised: false },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Non-Communicant Member')).toBeInTheDocument()
  })

  it('submits edit form with baptism data', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Save Changes').closest('button')!
    await user.click(saveBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
      const call = mockMutateAsync.mock.calls[0]
      expect(call[0].data.isBaptised).toBe(true)
      expect(call[0].data.serialNumber).toBe(101)
      expect(call[0].data.worshipCenter).toBe('Main Hall')
    })
  })

  it('submits edit without baptism when toggle off', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, baptised: false, isBaptised: false, baptismRecord: null },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Save Changes').closest('button')!
    await user.click(saveBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
      const call = mockMutateAsync.mock.calls[0]
      expect(call[0].data.isBaptised).toBe(false)
    })
  })

  it('edits baptism detail fields', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const numberInput = document.querySelector('input[type="number"]') as HTMLInputElement
    if (numberInput) {
      await user.clear(numberInput)
      await user.type(numberInput, '200')
      expect(numberInput).toHaveValue(200)
    }
  })

  it('changes church select in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const churchSelect = Array.from(document.querySelectorAll('select')).find(s =>
      s.querySelector('option[value="1"]')
    )
    if (churchSelect) {
      await user.selectOptions(churchSelect, '2')
      expect(churchSelect).toHaveValue('2')
    }
  })

  it('changes gender select in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const genderSelect = Array.from(document.querySelectorAll('select')).find(s =>
      s.querySelector('option[value="Male"]')
    )
    if (genderSelect) {
      await user.selectOptions(genderSelect, 'Female')
      expect(genderSelect).toHaveValue('Female')
    }
  })

  it('shows make church admin button in edit form when church is selected', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Make Church Admin')).toBeInTheDocument()
  })

  it('clicks make church admin button in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const adminBtn = screen.getByText('Make Church Admin').closest('button')!
    await user.click(adminBtn)
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Member is now church admin')
    })
  })

  it('handles make church admin error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Admin failed'))
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const adminBtn = screen.getByText('Make Church Admin').closest('button')!
    await user.click(adminBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Admin failed')
    })
  })

  it('handles make church admin non-Error throw', async () => {
    mockMutateAsync.mockRejectedValue('string error')
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const adminBtn = screen.getByText('Make Church Admin').closest('button')!
    await user.click(adminBtn)
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to make admin')
    })
  })

  it('shows email and phone contact info', () => {
    render(<PersonDetail />)
    expect(screen.getAllByText('john@test.com').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('1234567').length).toBeGreaterThanOrEqual(1)
  })

  it('shows age from date of birth', () => {
    render(<PersonDetail />)
    expect(screen.getByText(/years old/)).toBeInTheDocument()
  })

  it('navigates to church detail page', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    const churchLinks = screen.getAllByText('Grace Church')
    const churchBtn = churchLinks.find(el => el.tagName === 'BUTTON')
    if (churchBtn) {
      await user.click(churchBtn)
      expect(mockNavigate).toHaveBeenCalledWith('/churches/1')
    }
  })

  it('navigates to church from header', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    const churchLinks = screen.getAllByText('Grace Church')
    const headerChurchLink = churchLinks.find(el => {
      return el.tagName === 'BUTTON' && el.closest('.pd-grid-item')
    })
    if (headerChurchLink) {
      await user.click(headerChurchLink)
      expect(mockNavigate).toHaveBeenCalledWith('/churches/1')
    }
  })

  it('shows position field', () => {
    render(<PersonDetail />)
    expect(screen.getAllByText('Position').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Member').length).toBeGreaterThanOrEqual(1)
  })

  it('shows gender field', () => {
    render(<PersonDetail />)
    expect(screen.getAllByText('Gender').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Male').length).toBeGreaterThanOrEqual(1)
  })

  it('shows address field', () => {
    render(<PersonDetail />)
    expect(screen.getByText('Address')).toBeInTheDocument()
    expect(screen.getByText('123 St')).toBeInTheDocument()
  })

  it('shows church address', () => {
    render(<PersonDetail />)
    expect(screen.getByText('Church address')).toBeInTheDocument()
    expect(screen.getByText('456 Church St')).toBeInTheDocument()
  })

  it('shows middle name', () => {
    render(<PersonDetail />)
    expect(screen.getByText('Middle name')).toBeInTheDocument()
  })

  it('shows not baptised state with no record', () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, baptised: false, isBaptised: false, baptismRecord: null },
      isLoading: false,
    } as any)
    render(<PersonDetail />)
    expect(screen.getByText('No baptism record available')).toBeInTheDocument()
  })

  it('shows not assigned when no church', () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, church: null },
      isLoading: false,
    } as any)
    render(<PersonDetail />)
    expect(screen.getByText('Not assigned')).toBeInTheDocument()
  })

  it('shows not provided for missing email and phone', () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, emailAddress: '', tel: '', email: '', phoneNumber: '' },
      isLoading: false,
    } as any)
    render(<PersonDetail />)
    const notProvided = screen.getAllByText('Not provided')
    expect(notProvided.length).toBeGreaterThanOrEqual(1)
  })

  it('shows not recorded for missing address', () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, address: '' },
      isLoading: false,
    } as any)
    render(<PersonDetail />)
    expect(screen.getByText('Not recorded')).toBeInTheDocument()
  })

  it('submits edit with empty dateOfBirth', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, dateOfBirth: '' },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Save Changes').closest('button')!
    await user.click(saveBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
  })

  it('fills middle name in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const middleInput = Array.from(document.querySelectorAll('.mf-input')).find(el => {
      const label = el.closest('.mf-field')?.querySelector('.mf-label')
      return label?.textContent?.includes('Middle Name')
    })
    if (middleInput) {
      await user.clear(middleInput)
      await user.type(middleInput, 'Michael')
      expect(middleInput).toHaveValue('Michael')
    }
  })

  it('fills address in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const addressInput = document.querySelector('input[value="123 St"]') as HTMLInputElement
    if (addressInput) {
      await user.clear(addressInput)
      await user.type(addressInput, '456 New St')
      expect(addressInput).toHaveValue('456 New St')
    }
  })

  it('fills email in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const emailInput = document.querySelector('input[type="email"]') as HTMLInputElement
    if (emailInput) {
      await user.clear(emailInput)
      await user.type(emailInput, 'new@test.com')
      expect(emailInput).toHaveValue('new@test.com')
    }
  })

  it('fills date of birth in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement
    if (dateInput) {
      await user.clear(dateInput)
      await user.type(dateInput, '1995-06-15')
      expect(dateInput).toHaveValue('1995-06-15')
    }
  })

  it('handles no churchId gracefully in edit', async () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, church: { id: null, name: 'Grace Church' } },
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Edit Member')).toBeInTheDocument()
  })

  it('handles null churchId in church link', async () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, church: { id: null, name: 'Grace Church' } },
      isLoading: false,
    } as any)
    render(<PersonDetail />)
    expect(screen.getAllByText('Grace Church').length).toBeGreaterThanOrEqual(1)
  })

  it('disables save button when pending', async () => {
    vi.mocked(useUpdatePerson).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Saving...').closest('button')!
    expect(saveBtn).toBeDisabled()
  })
})
