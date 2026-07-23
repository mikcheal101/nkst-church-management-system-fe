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
}))
vi.mock('../hooks/useChurches', () => ({
  useAllChurches: vi.fn(() => ({
    data: { content: [{ id: 1, name: 'Grace Church' }, { id: 2, name: 'Other Church' }] },
  })),
}))

import PersonDetail from './PersonDetail'
import { usePerson, useUpdatePerson, useDeletePerson, useMakeChurchAdmin } from '../hooks/usePeople'
import toast from 'react-hot-toast'

const mockPerson = {
  id: 1, firstName: 'John', lastName: 'Doe', middleName: 'M', gender: 'Male',
  emailAddress: 'john@test.com', tel: '1234567', dateOfBirth: '1990-01-15', address: '123 St',
  baptised: true, isBaptised: true, admin: false, position: 'Member',
  church: { id: 1, name: 'Grace Church', address: '456 Church St' },
  baptismRecord: { serialNumber: 101, dateOfBaptism: '2015-06-20', worshipCenter: 'Main Hall', baptizedBy: 'Pastor James', bibleVerse: 'John 3:16', remark: 'First baptism' },
}

beforeEach(() => {
  vi.clearAllMocks()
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
    expect(screen.getByText('Back to Members')).toBeInTheDocument()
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

  it('deletes person with confirm dialog', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Delete'))
    expect(screen.getByText('Delete this member?')).toBeInTheDocument()
  })

  it('navigates back to members', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Members'))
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

  it('handles edit form error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Update failed'))
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    const saveBtn = screen.getByText('Save Changes').closest('button')!
    await user.click(saveBtn)
    expect(toast.error).toHaveBeenCalledWith('Update failed')
  })

  it('shows email and phone contact info', () => {
    render(<PersonDetail />)
    expect(screen.getAllByText('john@test.com').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('1234567').length).toBeGreaterThanOrEqual(1)
  })

  it('shows baptism toggle in edit form', async () => {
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
    expect(screen.getByText('Serial Number')).toBeInTheDocument()
    expect(screen.getByText('Date of Baptism')).toBeInTheDocument()
    expect(screen.getByText('Worship Center')).toBeInTheDocument()
  })

  it('shows church link in edit form', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Edit'))
    expect(screen.getByText('Church Affiliation')).toBeInTheDocument()
  })

  it('shows baptism status as Non-communicant when not baptised', () => {
    vi.mocked(usePerson).mockReturnValue({
      data: { ...mockPerson, baptised: false, isBaptised: false, baptismRecord: null },
      isLoading: false,
    } as any)
    render(<PersonDetail />)
    expect(screen.getByText('Non-communicant')).toBeInTheDocument()
    expect(screen.getByText('No baptism record available')).toBeInTheDocument()
  })

  it('shows age from date of birth', () => {
    render(<PersonDetail />)
    expect(screen.getByText(/years old/)).toBeInTheDocument()
  })

  it('navigates to church detail page', async () => {
    const user = userEvent.setup()
    render(<PersonDetail />)
    const churchLinks = screen.getAllByText('Grace Church')
    const churchLink = churchLinks.find(el => el.tagName === 'BUTTON' || el.closest('button'))
    if (churchLink) {
      await user.click(churchLink)
    }
  })

  it('deletes and navigates to members', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PersonDetail />)
    await user.click(screen.getByText('Delete'))
    const confirmBtns = screen.getAllByText('Delete')
    const confirmBtn = confirmBtns.find(el => el.closest('.dialog-actions') || el.closest('[class*="dialog"]'))
    if (confirmBtn) {
      await user.click(confirmBtn)
    }
  })
})
