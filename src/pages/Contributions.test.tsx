import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ children }: any) => children,
}))
vi.mock('../shared/utils/swal', () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showConfirm: vi.fn().mockResolvedValue(true),
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
const mockUseContributionsList = vi.fn()
vi.mock('../hooks/useContributions', () => ({
  useContributionsList: (...args: any[]) => mockUseContributionsList(...args),
  useRecordContribution: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}))

vi.mock('../shared/components/DataTable', () => ({
  default: ({ data, loading, emptyMessage }: any) => {
    if (loading) return <div className="table-loading">loading</div>
    if (!data?.length) return <div className="table-empty">{emptyMessage || 'No data'}</div>
    return (
      <table data-testid="data-table">
        <tbody>
          {data.map((r: any, i: number) => (
            <tr key={i}><td>{r.contributorName}</td><td>{r.amount}</td><td>{r.type}</td></tr>
          ))}
        </tbody>
      </table>
    )
  },
}))

import Contributions from './Contributions'
import { useContributionsList } from '../hooks/useContributions'
import { showSuccessToast, showErrorToast } from '../shared/utils/swal'

beforeEach(() => {
  vi.clearAllMocks()
  mockMutateAsync.mockResolvedValue(undefined)
  mockUseContributionsList.mockReturnValue({
    data: [
      { id: '1', contributorName: 'John Doe', amount: 50000, currency: 'NGN', type: 'tithe', notes: 'Monthly tithe', createdAt: '2024-01-15T10:00:00Z' },
      { id: '2', contributorName: 'Jane Smith', amount: 100, currency: 'USD', type: 'offering', notes: '', createdAt: '2024-01-10T10:00:00Z' },
    ],
    isLoading: false,
  })
})

describe('Contributions', () => {
  it('renders title and data table', () => {
    render(<Contributions />)
    expect(screen.getByText('contributions.title')).toBeInTheDocument()
    expect(screen.getByText('contributions.description')).toBeInTheDocument()
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Jane Smith')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    mockUseContributionsList.mockReturnValue({ data: undefined, isLoading: true })
    render(<Contributions />)
    expect(screen.getByText('loading')).toBeInTheDocument()
  })

  it('shows empty state', () => {
    mockUseContributionsList.mockReturnValue({ data: [], isLoading: false })
    render(<Contributions />)
    expect(screen.getByText('No data')).toBeInTheDocument()
  })

  it('opens the new contribution form', async () => {
    const user = userEvent.setup()
    render(<Contributions />)
    await user.click(screen.getByText('contributions.newContribution'))
    expect(screen.getByText('contributions.newContribution', { selector: 'h3' })).toBeInTheDocument()
  })

  it('validates required fields on submit', async () => {
    const user = userEvent.setup()
    render(<Contributions />)
    await user.click(screen.getByText('contributions.newContribution'))
    fireEvent.submit(screen.getByText('common.save').closest('form')!)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('validation.requiredFields')
    })
  })

  it('submits a new contribution successfully', async () => {
    const user = userEvent.setup()
    render(<Contributions />)
    await user.click(screen.getByText('contributions.newContribution'))

    const nameInput = document.querySelector('input:not([type="number"])') as HTMLInputElement
    const amountInput = document.querySelector('input[type="number"]') as HTMLInputElement
    await user.type(nameInput, 'Test Member')
    await user.type(amountInput, '10000')

    fireEvent.submit(screen.getByText('common.save').closest('form')!)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
      expect(showSuccessToast).toHaveBeenCalledWith('contributions.createSuccess')
    })
  })

  it('closes form on cancel', async () => {
    const user = userEvent.setup()
    render(<Contributions />)
    await user.click(screen.getByText('contributions.newContribution'))
    expect(screen.getByText('contributions.newContribution', { selector: 'h3' })).toBeInTheDocument()
    await user.click(screen.getByText('common.cancel'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
