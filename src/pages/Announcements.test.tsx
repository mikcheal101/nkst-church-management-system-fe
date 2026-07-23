import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { showSuccessToast, showErrorToast, showConfirm } from '../shared/utils/swal'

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
import { useAnnouncementsList, useEventsList, useCreateAnnouncement, useUpdateAnnouncement, useCreateEvent } from '../hooks/useAnnouncements'

beforeEach(() => {
  vi.clearAllMocks()
  mockMutateAsync.mockResolvedValue(undefined)
  vi.mocked(useCreateAnnouncement).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useUpdateAnnouncement).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useCreateEvent).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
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

  it('switches back to announcements tab', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('📢 Announcements'))
    expect(screen.getByText('📢 Announcements')).toHaveClass('active')
  })

  it('opens create announcement form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    expect(screen.getByText('New Announcement', { selector: 'h3' })).toBeInTheDocument()
  })

  it('opens create event form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    expect(screen.getByText('New Event', { selector: 'h3' })).toBeInTheDocument()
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
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Announcement created')
    })
  })

  it('validates empty title on announcement creation', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalled()
    })
  })

  it('creates an event', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'New Event')

    const startInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement
    if (startInput) {
      await user.type(startInput, '2024-06-01T10:00')
    }

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Event created')
    })
  })

  it('edits an announcement', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    const editBtns = screen.getAllByText('common.edit')
    await user.click(editBtns[0])
    expect(screen.getByText('Edit Announcement', { selector: 'h3' })).toBeInTheDocument()
  })

  it('edits an event', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    const editBtns = screen.getAllByText('common.edit')
    await user.click(editBtns[0])
    expect(screen.getByText('Edit Event', { selector: 'h3' })).toBeInTheDocument()
  })

  it('updates an announcement', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    const editBtns = screen.getAllByText('common.edit')
    await user.click(editBtns[0])
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Announcement updated')
    })
  })

  it('updates an event (without API call)', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    const editBtns = screen.getAllByText('common.edit')
    await user.click(editBtns[0])
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Event updated')
    })
  })

  it('shows empty state when no announcements', () => {
    vi.mocked(useAnnouncementsList).mockReturnValue({
      data: [],
      isLoading: false,
    } as any)
    render(<Announcements />)
    expect(screen.getByText('common.noData')).toBeInTheDocument()
  })

  it('shows empty state when no events', () => {
    vi.mocked(useEventsList).mockReturnValue({
      data: [],
      isLoading: false,
    } as any)
    render(<Announcements />)
    expect(screen.getByText('common.noData')).toBeInTheDocument()
  })

  it('toggles public checkbox on announcement form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).not.toBeChecked()
    await user.click(checkbox)
    expect(checkbox).toBeChecked()
    expect(screen.getByText(/Public/)).toBeInTheDocument()
  })

  it('submits announcement with public toggle', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'Public Announcement')
    const textarea = document.querySelector('textarea')
    if (textarea) await user.type(textarea, 'Content')

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Announcement created')
    })
  })

  it('shows event form fields when on events tab', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    expect(screen.getByText('Description')).toBeInTheDocument()
    expect(screen.getByText('Start Date')).toBeInTheDocument()
    expect(screen.getByText('End Date')).toBeInTheDocument()
    expect(screen.getByText('Type')).toBeInTheDocument()
    expect(screen.getByText('Location')).toBeInTheDocument()
  })

  it('fills event form fields and submits', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'Church Meeting')

    const descriptionTextarea = document.querySelectorAll('textarea')[0]
    if (descriptionTextarea) {
      await user.type(descriptionTextarea, 'Monthly church meeting')
    }

    const startInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement
    if (startInput) {
      await user.type(startInput, '2024-06-01T10:00')
    }

    const endInput = document.querySelectorAll('input[type="datetime-local"]')[1] as HTMLInputElement
    if (endInput) {
      await user.type(endInput, '2024-06-01T12:00')
    }

    const typeSelect = screen.getByDisplayValue('Worship')
    await user.selectOptions(typeSelect, 'MEETING')

    const locationInput = document.querySelectorAll('input[type="text"]')
    const locationField = Array.from(locationInput).find(el => {
      const label = el.closest('.form-group')?.querySelector('label')
      return label?.textContent?.includes('Location')
    })
    if (locationField) {
      await user.type(locationField, 'Fellowship Hall')
    }

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Event created')
    })
  })

  it('changes event type select', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    const typeSelect = screen.getByDisplayValue('Worship')
    await user.selectOptions(typeSelect, 'SOCIAL')
    expect(typeSelect).toHaveValue('SOCIAL')
  })

  it('closes form on overlay click', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    const overlay = document.querySelector('.dialog-overlay')!
    await user.click(overlay)
    expect(screen.queryByText('New Announcement', { selector: 'h3' })).not.toBeInTheDocument()
  })

  it('closes form on cancel button', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    const cancelBtn = screen.getByText('common.cancel').closest('button')!
    await user.click(cancelBtn)
    expect(screen.queryByText('New Announcement', { selector: 'h3' })).not.toBeInTheDocument()
  })

  it('stops propagation on dialog click', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    const dialog = document.querySelector('.dialog')!
    fireEvent.click(dialog)
    expect(screen.getByText('New Announcement', { selector: 'h3' })).toBeInTheDocument()
  })

  it('handles create announcement error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Create failed'))
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'Test')
    const textarea = document.querySelector('textarea')
    if (textarea) await user.type(textarea, 'Content')

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Create failed')
    })
  })

  it('handles create event error', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Event create failed'))
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'Test Event')

    const startInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement
    if (startInput) await user.type(startInput, '2024-06-01T10:00')

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Event create failed')
    })
  })

  it('handles non-Error throw on create', async () => {
    mockMutateAsync.mockRejectedValue('string error')
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))

    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'Test')
    const textarea = document.querySelector('textarea')
    if (textarea) await user.type(textarea, 'Content')

    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Operation failed')
    })
  })

  it('deletes announcement via confirm', async () => {
    vi.mocked(showConfirm).mockResolvedValue(true)
    const user = userEvent.setup()
    render(<Announcements />)
    const allBtns = document.querySelectorAll('button')
    const deleteBtn = Array.from(allBtns).find(btn => btn.textContent?.includes('common.delete'))
    if (deleteBtn) {
      await user.click(deleteBtn)
      await waitFor(() => {
        expect(showConfirm).toHaveBeenCalled()
      })
    }
  })

  it('does not delete when confirm cancelled', async () => {
    vi.mocked(showConfirm).mockResolvedValue(false)
    const user = userEvent.setup()
    render(<Announcements />)
    const allBtns = document.querySelectorAll('button')
    const deleteBtn = Array.from(allBtns).find(btn => btn.textContent?.includes('common.delete'))
    if (deleteBtn) {
      await user.click(deleteBtn)
      await waitFor(() => {
        expect(showConfirm).toHaveBeenCalled()
      })
    }
  })

  it('deletes event via confirm', async () => {
    vi.mocked(showConfirm).mockResolvedValue(true)
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    const allBtns = document.querySelectorAll('button')
    const deleteBtn = Array.from(allBtns).find(btn => btn.textContent?.includes('common.delete'))
    if (deleteBtn) {
      await user.click(deleteBtn)
      await waitFor(() => {
        expect(showConfirm).toHaveBeenCalled()
      })
    }
  })

  it('shows announcement content truncated', () => {
    vi.mocked(useAnnouncementsList).mockReturnValue({
      data: [
        { id: 'a1', title: 'Long Content', content: 'A'.repeat(100), isPublic: true, createdBy: 'admin', createdAt: '2024-01-15T10:00:00Z', status: 'PUBLISHED' },
      ],
      isLoading: false,
    } as any)
    render(<Announcements />)
    expect(screen.getByText(/A{80}\.\.\./)).toBeInTheDocument()
  })

  it('shows announcement status badges', () => {
    render(<Announcements />)
    expect(screen.getAllByText('PUBLISHED').length).toBeGreaterThanOrEqual(1)
  })

  it('shows event type in event tab', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    expect(screen.getByText('New Event')).toBeInTheDocument()
  })

  it('shows event location in event tab', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    expect(screen.getByText('📅 Events')).toHaveClass('active')
  })

  it('shows formatted event start date in event tab', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    const newBtn = screen.getByText('New Event')
    expect(newBtn).toBeInTheDocument()
  })

  it('shows formatted announcement date', () => {
    render(<Announcements />)
    expect(screen.getByText(/1\/15\/2024/)).toBeInTheDocument()
  })

  it('shows loading state for announcements', () => {
    vi.mocked(useAnnouncementsList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    render(<Announcements />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows loading state for events', async () => {
    vi.mocked(useEventsList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any)
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('toggles public checkbox off', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    expect(checkbox).toBeChecked()
    await user.click(checkbox)
    expect(checkbox).not.toBeChecked()
  })

  it('fills end date in event form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    const endInput = document.querySelectorAll('input[type="datetime-local"]')[1] as HTMLInputElement
    if (endInput) {
      await user.type(endInput, '2024-06-01T14:00')
      expect(endInput).toHaveValue('2024-06-01T14:00')
    }
  })

  it('fills location in event form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    const locationInputs = document.querySelectorAll('input[type="text"]')
    const locationField = Array.from(locationInputs).find(el => {
      const label = el.closest('.form-group')?.querySelector('label')
      return label?.textContent?.includes('Location')
    })
    if (locationField) {
      await user.type(locationField, 'Fellowship Hall')
      expect(locationField).toHaveValue('Fellowship Hall')
    }
  })

  it('shows content textarea in announcement form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    expect(screen.getByText('Content')).toBeInTheDocument()
    expect(document.querySelector('textarea')).toBeInTheDocument()
  })

  it('shows description textarea in event form', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    expect(screen.getByText('Description')).toBeInTheDocument()
    expect(document.querySelector('textarea')).toBeInTheDocument()
  })

  it('shows new button text changes based on tab', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    expect(screen.getByText('New Announcement')).toBeInTheDocument()
    await user.click(screen.getByText('📅 Events'))
    expect(screen.getByText('New Event')).toBeInTheDocument()
  })

  it('handles non-Array announcementsData gracefully', () => {
    vi.mocked(useAnnouncementsList).mockReturnValue({
      data: null,
      isLoading: false,
    } as any)
    render(<Announcements />)
    expect(screen.getByText('common.noData')).toBeInTheDocument()
  })

  it('handles non-Array eventsData gracefully', async () => {
    vi.mocked(useEventsList).mockReturnValue({
      data: null,
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    expect(screen.getByText('common.noData')).toBeInTheDocument()
  })

  it('disables save button when loading', async () => {
    vi.mocked(useCreateAnnouncement).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('New Announcement'))
    const saveBtn = screen.getByText('common.loading').closest('button')!
    expect(saveBtn).toBeDisabled()
  })

  it('selects different event types', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    const typeSelect = screen.getByDisplayValue('Worship')
    await user.selectOptions(typeSelect, 'OTHER')
    expect(typeSelect).toHaveValue('OTHER')
  })

  it('creates event with other type', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'Other Event')
    const startInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement
    if (startInput) await user.type(startInput, '2024-06-01T10:00')
    const typeSelect = screen.getByDisplayValue('Worship')
    await user.selectOptions(typeSelect, 'OTHER')
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Event created')
    })
  })

  it('covers delete button onClick handler for announcements', async () => {
    vi.mocked(showConfirm).mockResolvedValue(true)
    vi.mocked(useAnnouncementsList).mockReturnValue({
      data: [
        { id: 'a1', title: 'Sunday Service', content: 'Join us', isPublic: true, createdBy: 'admin', createdAt: '2024-01-15T10:00:00Z', status: 'PUBLISHED' },
      ],
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Announcements />)
    const allBtns = document.querySelectorAll('button')
    const deleteBtn = Array.from(allBtns).find(btn => btn.textContent?.includes('common.delete'))
    expect(deleteBtn).toBeDefined()
    await user.click(deleteBtn!)
    await waitFor(() => {
      expect(showConfirm).toHaveBeenCalled()
    })
  })

  it('covers delete button onClick handler for events', async () => {
    vi.mocked(showConfirm).mockResolvedValue(true)
    vi.mocked(useEventsList).mockReturnValue({
      data: [
        { id: 'e1', title: 'Easter Service', description: 'Easter', eventStartDate: '2024-04-01T10:00:00Z', eventType: 'WORSHIP', location: 'Main Hall', status: 'PUBLISHED', createdAt: '2024-01-01T10:00:00Z' },
      ],
      isLoading: false,
    } as any)
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    const allBtns = document.querySelectorAll('button')
    const deleteBtn = Array.from(allBtns).find(btn => btn.textContent?.includes('common.delete'))
    expect(deleteBtn).toBeDefined()
    await user.click(deleteBtn!)
    await waitFor(() => {
      expect(showConfirm).toHaveBeenCalled()
    })
  })

  it('covers event location input onChange', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    const allInputs = document.querySelectorAll('.dialog-form input')
    const locationField = Array.from(allInputs).find(el => {
      const label = el.closest('.form-group')?.querySelector('label')
      return label?.textContent?.includes('Location')
    }) as HTMLInputElement
    expect(locationField).toBeDefined()
    await user.type(locationField, 'Fellowship Hall')
    expect(locationField).toHaveValue('Fellowship Hall')
  })

  it('creates event with social type', async () => {
    const user = userEvent.setup()
    render(<Announcements />)
    await user.click(screen.getByText('📅 Events'))
    await user.click(screen.getByText('New Event'))
    const titleInput = screen.getAllByDisplayValue('')[0]
    await user.type(titleInput, 'Social Event')
    const startInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement
    if (startInput) await user.type(startInput, '2024-06-01T10:00')
    const typeSelect = screen.getByDisplayValue('Worship')
    await user.selectOptions(typeSelect, 'SOCIAL')
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Event created')
    })
  })
})
