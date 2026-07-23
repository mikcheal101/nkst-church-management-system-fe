import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))

const mockUseNotificationTemplates = vi.fn()
vi.mock('../hooks/useNotifications', () => ({
  useNotificationTemplates: (...args: any[]) => mockUseNotificationTemplates(...args),
}))

import Notifications from './Notifications'
import { useNotificationTemplates } from '../hooks/useNotifications'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Notifications', () => {
  it('shows loading state', () => {
    mockUseNotificationTemplates.mockReturnValue({ data: undefined, isLoading: true })
    render(<Notifications />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('renders title and description', () => {
    mockUseNotificationTemplates.mockReturnValue({ data: [], isLoading: false })
    render(<Notifications />)
    expect(screen.getByText('notifications.title')).toBeInTheDocument()
    expect(screen.getByText('notifications.description')).toBeInTheDocument()
  })

  it('shows empty state when no notifications', () => {
    mockUseNotificationTemplates.mockReturnValue({ data: [], isLoading: false })
    render(<Notifications />)
    expect(screen.getByText('notifications.noNotifications')).toBeInTheDocument()
  })

  it('renders notification list with items', () => {
    mockUseNotificationTemplates.mockReturnValue({
      data: [
        { id: 'n1', title: 'New Member', message: 'A new member joined', read: false, type: 'MEMBER', createdAt: '2024-01-15T10:00:00Z' },
        { id: 'n2', title: 'Contribution', message: 'New contribution received', read: true, type: 'CONTRIBUTION', createdAt: '2024-01-10T10:00:00Z' },
      ],
      isLoading: false,
    })
    render(<Notifications />)
    expect(screen.getByText('New Member')).toBeInTheDocument()
    expect(screen.getByText('Contribution')).toBeInTheDocument()
    expect(screen.queryByText('notifications.noNotifications')).not.toBeInTheDocument()
  })

  it('shows mark all read button when unread notifications exist', () => {
    mockUseNotificationTemplates.mockReturnValue({
      data: [
        { id: 'n1', title: 'Unread', message: 'msg', read: false, type: 'MEMBER', createdAt: '2024-01-15T10:00:00Z' },
      ],
      isLoading: false,
    })
    render(<Notifications />)
    expect(screen.getByText('notifications.markAllRead')).toBeInTheDocument()
  })

  it('hides mark all read button when all read', () => {
    mockUseNotificationTemplates.mockReturnValue({
      data: [
        { id: 'n1', title: 'Read', message: 'msg', read: true, type: 'MEMBER', createdAt: '2024-01-15T10:00:00Z' },
      ],
      isLoading: false,
    })
    render(<Notifications />)
    expect(screen.queryByText('notifications.markAllRead')).not.toBeInTheDocument()
  })

  it('renders unread class on unread items', () => {
    mockUseNotificationTemplates.mockReturnValue({
      data: [
        { id: 'n1', title: 'Unread Item', message: 'msg', read: false, type: 'MEMBER', createdAt: '2024-01-15T10:00:00Z' },
        { id: 'n2', title: 'Read Item', message: 'msg', read: true, type: 'MEMBER', createdAt: '2024-01-10T10:00:00Z' },
      ],
      isLoading: false,
    })
    render(<Notifications />)
    const unreadItems = document.querySelectorAll('.notification-item.unread')
    expect(unreadItems.length).toBe(1)
    const readItems = document.querySelectorAll('.notification-item:not(.unread)')
    expect(readItems.length).toBe(1)
  })

  it('handles non-array data gracefully', () => {
    mockUseNotificationTemplates.mockReturnValue({ data: null, isLoading: false })
    render(<Notifications />)
    expect(screen.getByText('notifications.noNotifications')).toBeInTheDocument()
  })
})
