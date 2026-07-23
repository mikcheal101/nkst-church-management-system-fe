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
vi.mock('../shared/utils/swal', () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showConfirm: vi.fn().mockResolvedValue(true),
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/useChurches', () => ({
  useChurch: vi.fn(() => ({
    data: {
      id: 1, name: 'Grace Church', address: '123 Main St',
      parentChurch: null, parentChurchId: null,
      pastors: [{ id: 1, name: 'Pastor John', phoneNumber: '1111111', email: 'pastor@test.com' }],
      elders: [{ id: 2, name: 'Elder Jane', phoneNumber: '2222222', email: 'elder@test.com' }],
      deacons: [],
    },
    isLoading: false,
  })),
  useUpdateChurch: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useSubChurches: vi.fn(() => ({
    data: [{ id: 3, name: 'Branch Church', address: '789 Branch St' }],
  })),
}))
vi.mock('../hooks/usePeople', () => ({
  useChurchMembers: vi.fn(() => ({
    data: {
      content: [
        { id: 1, firstName: 'John', lastName: 'Doe', admin: true, church: { id: 1, name: 'Grace Church' } },
        { id: 2, firstName: 'Jane', lastName: 'Smith', admin: false, baptised: true, church: { id: 1, name: 'Grace Church' } },
      ],
    },
  })),
}))

import ChurchDetail from './ChurchDetail'
import { useChurch, useUpdateChurch, useSubChurches } from '../hooks/useChurches'
import { showSuccessToast } from '../shared/utils/swal'

const defaultChurchData = {
  id: 1, name: 'Grace Church', address: '123 Main St',
  parentChurch: null, parentChurchId: null,
  pastors: [{ id: 1, name: 'Pastor John', phoneNumber: '1111111', email: 'pastor@test.com' }],
  elders: [{ id: 2, name: 'Elder Jane', phoneNumber: '2222222', email: 'elder@test.com' }],
  deacons: [],
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useChurch).mockReturnValue({
    data: defaultChurchData,
    isLoading: false,
  } as any)
  vi.mocked(useSubChurches).mockReturnValue({
    data: [{ id: 3, name: 'Branch Church', address: '789 Branch St' }],
  } as any)
  vi.mocked(useUpdateChurch).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
})

describe('ChurchDetail', () => {
  it('renders church details', () => {
    render(<ChurchDetail />)
    expect(screen.getAllByText('Grace Church').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('123 Main St')).toBeInTheDocument()
    expect(screen.getByText('Admin: John Doe')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    vi.mocked(useChurch).mockReturnValue({ data: undefined, isLoading: true } as any)
    render(<ChurchDetail />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows not found when church is null', () => {
    vi.mocked(useChurch).mockReturnValue({ data: null, isLoading: false } as any)
    render(<ChurchDetail />)
    expect(screen.getByText('churches.notFound')).toBeInTheDocument()
    expect(screen.getByText('common.back')).toBeInTheDocument()
  })

  it('shows pastors card', () => {
    render(<ChurchDetail />)
    expect(screen.getByText('Pastors')).toBeInTheDocument()
    expect(screen.getByText('Pastor John')).toBeInTheDocument()
  })

  it('shows elders card', () => {
    render(<ChurchDetail />)
    expect(screen.getByText('Elders')).toBeInTheDocument()
    expect(screen.getByText('Elder Jane')).toBeInTheDocument()
  })

  it('shows members card', () => {
    render(<ChurchDetail />)
    expect(screen.getAllByText('Members').length).toBeGreaterThanOrEqual(1)
  })

  it('navigates back to churches', async () => {
    const user = userEvent.setup()
    render(<ChurchDetail />)
    await user.click(screen.getByText('Churches'))
  })

  it('toggles collapsible card with click', async () => {
    const user = userEvent.setup()
    render(<ChurchDetail />)
    const pastorsHeader = screen.getByText('Pastors').closest('.cd-card-header')!
    await user.click(pastorsHeader)
    expect(pastorsHeader.closest('.cd-card')).toHaveClass('is-open')
  })

  it('toggles collapsible card with Enter key', () => {
    render(<ChurchDetail />)
    const header = screen.getByText('Pastors').closest('.cd-card-header')!
    fireEvent.keyDown(header, { key: 'Enter' })
    expect(header.closest('.cd-card')).toHaveClass('is-open')
  })

  it('toggles collapsible card with Space key', () => {
    render(<ChurchDetail />)
    const header = screen.getByText('Pastors').closest('.cd-card-header')!
    fireEvent.keyDown(header, { key: ' ' })
    expect(header.closest('.cd-card')).toHaveClass('is-open')
  })

  it('renders sub churches section', () => {
    render(<ChurchDetail />)
    expect(screen.getAllByText('Sub Churches').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Branch Church').length).toBeGreaterThanOrEqual(1)
  })

  it('displays parent name as dash when no parent church', () => {
    render(<ChurchDetail />)
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1)
  })

  it('shows parent church name when parentChurch exists', () => {
    vi.mocked(useChurch).mockReturnValue({
      data: { ...defaultChurchData, parentChurch: { id: 5, name: 'Main Church' } },
      isLoading: false,
    } as any)
    render(<ChurchDetail />)
    expect(screen.getByText('Main Church')).toBeInTheDocument()
  })

  it('shows parent church id when parentChurchId exists but no object', () => {
    vi.mocked(useChurch).mockReturnValue({
      data: { ...defaultChurchData, parentChurchId: 99 },
      isLoading: false,
    } as any)
    render(<ChurchDetail />)
    expect(screen.getByText('#99')).toBeInTheDocument()
  })

  it('opens edit position modal when edit button clicked', async () => {
    const user = userEvent.setup()
    render(<ChurchDetail />)
    const editBtn = document.querySelector('button[title="Edit"]') as HTMLButtonElement
    expect(editBtn).toBeInTheDocument()
    await user.click(editBtn)
    expect(screen.getByText(/Edit Pastor John/)).toBeInTheDocument()
  })

  it('edits position holder and calls mutateAsync', async () => {
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ChurchDetail />)
    const editBtn = document.querySelector('button[title="Edit"]') as HTMLButtonElement
    await user.click(editBtn)
    const saveBtn = screen.getByText('Save').closest('button')!
    await user.click(saveBtn)
    expect(mockMutateAsync).toHaveBeenCalled()
  })

  it('removes position holder after confirm', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    mockMutateAsync.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ChurchDetail />)
    const removeBtn = document.querySelector('button[title="Remove"]') as HTMLButtonElement
    await user.click(removeBtn)
    expect(mockMutateAsync).toHaveBeenCalled()
    expect(showSuccessToast).toHaveBeenCalled()
    vi.restoreAllMocks()
  })

  it('does not remove when confirm cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<ChurchDetail />)
    const removeBtn = document.querySelector('button[title="Remove"]') as HTMLButtonElement
    await user.click(removeBtn)
    expect(mockMutateAsync).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })

  it('opens assign modal when assign button clicked', async () => {
    const user = userEvent.setup()
    render(<ChurchDetail />)
    const addBtn = document.querySelector('.cd-add-btn') as HTMLButtonElement
    await user.click(addBtn)
    expect(screen.getByText('Assign Pastors')).toBeInTheDocument()
  })

  it('shows member status as Communicant for baptised', () => {
    render(<ChurchDetail />)
    expect(screen.getByText('Communicant Member')).toBeInTheDocument()
  })

  it('searches in searchable table', async () => {
    const user = userEvent.setup()
    render(<ChurchDetail />)
    const searchInput = screen.getAllByPlaceholderText(/Search/)[0]
    await user.type(searchInput, 'Pastor')
    expect(searchInput).toHaveValue('Pastor')
  })
})
