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
vi.mock('../shared/utils/swal', () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showConfirm: vi.fn().mockResolvedValue(true),
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/useAnnouncements', () => ({
  useAnnouncementsList: vi.fn(() => ({
    data: [
      { id: 'a1', title: 'Sunday Service', content: 'Join us for Sunday service at 10am', isPublic: true, createdBy: 'admin', createdAt: '2024-01-15T10:00:00Z', status: 'PUBLISHED' },
      { id: 'a2', title: 'Bible Study', content: 'Weekly Bible study every Wednesday at 6pm', isPublic: false, createdBy: 'admin', createdAt: '2024-01-10T10:00:00Z', status: 'DRAFT' },
    ],
    isLoading: false,
  })),
  useEventsList: vi.fn(() => ({
    data: [
      { id: 'e1', title: 'Easter Service', description: 'Easter celebration', eventStartDate: '2024-04-01T10:00:00Z', eventEndDate: '2024-04-01T12:00:00Z', eventType: 'WORSHIP', location: 'Main Hall', status: 'PUBLISHED', createdAt: '2024-01-01T10:00:00Z' },
    ],
    isLoading: false,
  })),
  useCreateAnnouncement: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useUpdateAnnouncement: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useCreateEvent: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))

import Announcements from './Announcements'
import { useAnnouncementsList, useEventsList } from '../hooks/useAnnouncements'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Announcements', () => {
  it('renders announcements tab by default', () => {
    render(<Announcements />)
    expect(screen.getByText('Announcements & Events')).toBeInTheDocument()
    expect(screen.getByText('📢 Announcements')).toHaveClass('active')
  })

  it('switches to events tab', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    expect(screen.getByText('📅 Events')).toHaveClass('active')
    expect(screen.getByText('📢 Announcements')).not.toHaveClass('active')
  })

  it('opens create announcement form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    expect(screen.getByText('New Announcement', { selector: 'h3' })).toBeInTheDocument()
  })

  it('creates an announcement', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'New Announcement')

    const textarea = document.querySelector('textarea')
    if (textarea) {
      await user.type(textarea, 'This is a new announcement content')
    }

    fireEvent.submit(document.querySelector('form')!)
  })

  it('opens create event form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    expect(screen.getByText('New Event', { selector: 'h3' })).toBeInTheDocument()
  })

  it('creates an event', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'New Event')

    const startInput = document.querySelector('input[type="datetime-local"]')
    if (startInput) {
      await user.type(startInput, '2024-06-01T10:00')
    }

    fireEvent.submit(document.querySelector('form')!)
  })

  it('edits an announcement', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    const editBtn = screen.getAllByText('common.edit')[0]
    await user.click(editBtn)
    expect(screen.getByText('Edit Announcement', { selector: 'h3' })).toBeInTheDocument()
  })

  it('shows empty state when no announcements', () => {
    vi.mocked(useAnnouncementsList).mockReturnValue({
      data: [],
      isLoading: false,
    } as any)
    render(<Announcements />)
    expect(screen.getByText('common.noData')).toBeInTheDocument()
  })
})
