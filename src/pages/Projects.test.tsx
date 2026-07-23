import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../shared/utils/swal', () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showConfirm: vi.fn().mockResolvedValue(true),
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
const mockUsePendingTasks = vi.fn()
vi.mock('../hooks/useWorkflows', () => ({
  usePendingTasks: (...args: any[]) => mockUsePendingTasks(...args),
  useTakeAction: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}))

vi.mock('../shared/components/DataTable', () => ({
  default: ({ data, loading, emptyMessage, columns }: any) => {
    if (loading) return <div className="table-loading">loading</div>
    if (!data?.length) return <div className="table-empty">{emptyMessage || 'No data'}</div>
    return (
      <table data-testid="data-table">
        <thead><tr>{columns?.map((c: any) => <th key={c.key}>{c.header}</th>)}</tr></thead>
        <tbody>
          {data.map((r: any, i: number) => (
            <tr key={i}>{columns?.map((c: any) => <td key={c.key}>{c.render ? c.render(r) : String(r[c.key] ?? '')}</td>)}</tr>
          ))}
        </tbody>
      </table>
    )
  },
}))

import Projects from './Projects'
import { usePendingTasks } from '../hooks/useWorkflows'
import { showSuccessToast, showErrorToast } from '../shared/utils/swal'

beforeEach(() => {
  vi.clearAllMocks()
  mockMutateAsync.mockResolvedValue(undefined)
  mockUsePendingTasks.mockReturnValue({
    data: [
      { stepId: 's1', workflowId: 'wf-1', requestType: 'CONTRIBUTION_PROJECT', resourceId: 'proj-1', stepName: 'Review', createdAt: '2024-01-15T10:00:00Z' },
      { stepId: 's2', workflowId: 'wf-2', requestType: 'EVENT_BOOKING', resourceId: 'evt-1', stepName: 'Approve', createdAt: '2024-01-10T10:00:00Z' },
    ],
    isLoading: false,
  })
})

describe('Projects', () => {
  it('renders page title and tabs', () => {
    render(<Projects />)
    expect(screen.getByText('Projects')).toBeInTheDocument()
    expect(screen.getByText('⏳ Pending Approval')).toHaveClass('active')
    expect(screen.getByText('📋 All Projects')).toBeInTheDocument()
  })

  it('shows pending tasks by default', () => {
    render(<Projects />)
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByText('Approve')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    mockUsePendingTasks.mockReturnValue({ data: undefined, isLoading: true })
    render(<Projects />)
    expect(screen.getByText('loading')).toBeInTheDocument()
  })

  it('shows empty state when no pending tasks', () => {
    mockUsePendingTasks.mockReturnValue({ data: [], isLoading: false })
    render(<Projects />)
    expect(screen.getByText('No pending approval tasks')).toBeInTheDocument()
  })

  it('switches to all projects tab', async () => {
    const user = userEvent.setup()
    render(<Projects />)
    await user.click(screen.getByText('📋 All Projects'))
    expect(screen.getByText('📋 All Projects')).toHaveClass('active')
    expect(screen.getByText('⏳ Pending Approval')).not.toHaveClass('active')
  })

  it('handles approve action', async () => {
    const user = userEvent.setup()
    render(<Projects />)
    const approveBtns = screen.getAllByText('✓ Approve')
    await user.click(approveBtns[0])
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({ stepId: 's1', data: { action: 'APPROVE', comments: '' } })
      expect(showSuccessToast).toHaveBeenCalledWith('Step approved')
    })
  })

  it('handles reject action', async () => {
    const user = userEvent.setup()
    render(<Projects />)
    const rejectBtns = screen.getAllByText('✗ Reject')
    await user.click(rejectBtns[0])
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({ stepId: 's1', data: { action: 'REJECT', comments: '' } })
      expect(showSuccessToast).toHaveBeenCalledWith('Step rejected')
    })
  })

  it('shows error toast on action failure', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Action failed'))
    const user = userEvent.setup()
    render(<Projects />)
    const approveBtns = screen.getAllByText('✓ Approve')
    await user.click(approveBtns[0])
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Action failed')
    })
  })
})
