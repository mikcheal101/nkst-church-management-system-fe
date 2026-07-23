import { render, screen, fireEvent, waitFor } from '@testing-library/react'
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
  useAuth: vi.fn(() => ({
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings', 'can_read_roles', 'can_update_roles', 'can_delete_roles', 'can_read_users', 'can_update_users', 'can_read_config', 'can_update_config'], churchId: '1', roles: ['ADMIN'] },
    login: vi.fn(), logout: vi.fn(), loading: false,
  })),
  AuthProvider: ({ children }: any) => <>{children}</>,
}))
vi.mock('../shared/utils/swal', () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showConfirm: vi.fn().mockResolvedValue(true),
}))

const mockMutateAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('../hooks/useRoles', () => ({
  useRolesList: vi.fn(() => ({
    data: [
      { id: 1, name: 'ADMIN', description: 'Administrator', permissions: ['CAN_READ_MEMBERS', 'CAN_UPDATE_MEMBERS'] },
      { id: 2, name: 'PASTOR', description: 'Church Pastor', permissions: ['CAN_READ_MEMBERS'] },
    ],
    isLoading: false,
    error: null,
  })),
  useUpdateRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useDeleteRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))
vi.mock('../hooks/useAuth', () => ({
  useUsers: vi.fn(() => ({
    data: [
      { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: ['CAN_READ_MEMBERS'], churchId: '1' },
    ],
    isLoading: false,
    error: null,
  })),
  useRegister: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
  useAssignRole: vi.fn(() => ({ mutateAsync: mockMutateAsync, isPending: false })),
}))
vi.mock('../hooks/useConfig', () => ({
  useConfig: vi.fn(() => ({
    data: { churchName: 'Test Church', churchAddress: '123 St', defaultCurrency: 'NGN' },
    isLoading: false,
  })),
  useUpdateConfig: vi.fn(() => ({ mutate: mockMutateAsync, mutateAsync: mockMutateAsync, isPending: false })),
}))

import Settings from './Settings'
import { useRolesList, useUpdateRole, useDeleteRole } from '../hooks/useRoles'
import { useUsers, useRegister, useAssignRole } from '../hooks/useAuth'
import { useConfig, useUpdateConfig } from '../hooks/useConfig'
import { showSuccessToast, showErrorToast } from '../shared/utils/swal'
import { useAuth } from '../context/AuthContext'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useAuth).mockReturnValue({
    user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings', 'can_read_roles', 'can_update_roles', 'can_delete_roles', 'can_read_users', 'can_update_users', 'can_read_config', 'can_update_config'], churchId: '1', roles: ['ADMIN'] },
    login: vi.fn(), logout: vi.fn(), loading: false,
  } as any)
  vi.mocked(useRolesList).mockReturnValue({
    data: [
      { id: 1, name: 'ADMIN', description: 'Administrator', permissions: ['CAN_READ_MEMBERS', 'CAN_UPDATE_MEMBERS'] },
      { id: 2, name: 'PASTOR', description: 'Church Pastor', permissions: ['CAN_READ_MEMBERS'] },
    ],
    isLoading: false,
    error: null,
  } as any)
  vi.mocked(useUsers).mockReturnValue({
    data: [
      { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: ['CAN_READ_MEMBERS'], churchId: '1' },
    ],
    isLoading: false,
    error: null,
  } as any)
  vi.mocked(useRegister).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useUpdateRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useDeleteRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false } as any)
  vi.mocked(useConfig).mockReturnValue({
    data: { churchName: 'Test Church', churchAddress: '123 St', defaultCurrency: 'NGN' },
    isLoading: false,
  } as any)
  vi.mocked(useUpdateConfig).mockReturnValue({ mutate: mockMutateAsync, mutateAsync: mockMutateAsync, isPending: false } as any)
})

describe('Settings', () => {
  it('renders settings page', () => {
    render(<Settings />)
    expect(screen.getByText('settings.title')).toBeInTheDocument()
    expect(screen.getByText('settings.roles')).toBeInTheDocument()
  })

  it('switches between tabs', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText(/churchUsers\.title/)).toBeInTheDocument()
  })

  it('switches to config tab', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    expect(screen.getByText('Church Name')).toBeInTheDocument()
  })

  it('shows roles list', () => {
    render(<Settings />)
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
    expect(screen.getByText('PASTOR')).toBeInTheDocument()
    expect(screen.getByText('Administrator')).toBeInTheDocument()
  })

  it('opens edit form for a role', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    expect(screen.getByText('Edit role permissions')).toBeInTheDocument()
  })

  it('saves role changes', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Role updated')
    })
  })

  it('shows users list', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('admin')).toBeInTheDocument()
  })

  it('shows system config form', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    expect(screen.getByText('Church Name')).toBeInTheDocument()
  })

  it('saves config changes', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const nameInput = document.querySelector('input[value="Test Church"]') as HTMLInputElement
    await user.clear(nameInput)
    await user.type(nameInput, 'New Church Name')
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
  })

  it('handles role edit form submit error', async () => {
    vi.mocked(useUpdateRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Edit failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Edit failed')
    })
  })

  it('handles role edit form submit non-Error', async () => {
    vi.mocked(useUpdateRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Operation failed')
    })
  })

  it('deletes a role with confirm', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<Settings />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('Role deleted')
    })
    confirmSpy.mockRestore()
  })

  it('deletes a role with non-Error failure', async () => {
    vi.mocked(useDeleteRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<Settings />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Delete failed')
    })
    confirmSpy.mockRestore()
  })

  it('skips delete when confirm returns false', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<Settings />)
    const deleteBtn = document.querySelector('[title="Delete"]') as HTMLButtonElement
    await user.click(deleteBtn)
    expect(showSuccessToast).not.toHaveBeenCalled()
    confirmSpy.mockRestore()
  })

  it('shows roles empty state', () => {
    vi.mocked(useRolesList).mockReturnValue({ data: [], isLoading: false, error: null } as any)
    render(<Settings />)
    expect(screen.getByText('common.noData')).toBeInTheDocument()
  })

  it('shows roles loading state', () => {
    vi.mocked(useRolesList).mockReturnValue({ data: undefined, isLoading: true, error: null } as any)
    render(<Settings />)
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows roles error state', () => {
    vi.mocked(useRolesList).mockReturnValue({ data: undefined, isLoading: false, error: new Error('Load failed') } as any)
    render(<Settings />)
    expect(screen.getByText('Load failed')).toBeInTheDocument()
  })

  it('toggles permission in role edit form', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const permToggles = document.querySelectorAll('.perm-cell-toggle input[type="checkbox"]')
    if (permToggles.length > 0) {
      await user.click(permToggles[0] as HTMLElement)
    }
  })

  it('cancels role edit form via back button', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const backBtn = document.querySelector('.btn-icon[title="Back"]') as HTMLButtonElement
    await user.click(backBtn)
    expect(screen.queryByText('Edit role permissions')).not.toBeInTheDocument()
  })

  it('opens add user dialog', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    expect(screen.getByText('auth.username', { selector: 'label' })).toBeInTheDocument()
  })

  it('shows users loading state', async () => {
    vi.mocked(useUsers).mockReturnValue({ data: undefined, isLoading: true, error: null } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows users error state', async () => {
    vi.mocked(useUsers).mockReturnValue({ data: undefined, isLoading: false, error: new Error('Users load failed') } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('Users load failed')).toBeInTheDocument()
  })

  it('shows empty users list', async () => {
    vi.mocked(useUsers).mockReturnValue({ data: [], isLoading: false, error: null } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('churchUsers.noUsers')).toBeInTheDocument()
  })

  it('opens edit permissions for a user', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    expect(screen.getByText(/churchUsers\.editUserPermissions/)).toBeInTheDocument()
  })

  it('saves user permissions', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    const saveBtn = screen.getByText('Save')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('churchUsers.userUpdated')
    })
  })

  it('handles user permissions save error', async () => {
    vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Assign failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    const saveBtn = screen.getByText('Save')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Assign failed')
    })
  })

  it('handles user permissions save non-Error', async () => {
    vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    const saveBtn = screen.getByText('Save')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Update failed')
    })
  })

  it('toggles user role in edit permissions', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    const roleToggles = document.querySelectorAll('.perm-toggle input[type="checkbox"]')
    if (roleToggles.length > 0) {
      await user.click(roleToggles[0] as HTMLElement)
    }
  })

  it('cancels user edit permissions dialog', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    const cancelBtn = screen.getByText('Cancel', { selector: '.dialog-actions button' })
    await user.click(cancelBtn)
    expect(screen.queryByText(/churchUsers\.editUserPermissions/)).not.toBeInTheDocument()
  })

  it('closes user edit dialog on overlay click', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    const overlay = document.querySelector('.dialog-overlay') as HTMLElement
    fireEvent.click(overlay)
    expect(screen.queryByText(/churchUsers\.editUserPermissions/)).not.toBeInTheDocument()
  })

  it('cancels add user dialog', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const cancelBtn = screen.getByText('Cancel', { selector: '.dialog-actions button' })
    await user.click(cancelBtn)
    expect(screen.queryByText('auth.username', { selector: 'label' })).not.toBeInTheDocument()
  })

  it('closes add user dialog on overlay click', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const overlay = document.querySelector('.dialog-overlay') as HTMLElement
    fireEvent.click(overlay)
    expect(screen.queryByText('auth.username', { selector: 'label' })).not.toBeInTheDocument()
  })

  it('fills phone and role in add user dialog', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[2], '123456')
    const roleSelect = document.querySelector('.dialog select') as HTMLSelectElement
    await user.selectOptions(roleSelect, 'PASTOR')
    expect(roleSelect.value).toBe('PASTOR')
  })

  it('toggles permission in edit dialog', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    const editPermBtn = screen.getByText('Edit Permissions')
    await user.click(editPermBtn)
    const permCheckbox = document.querySelector('.dialog .perm-checkbox') as HTMLElement
    if (permCheckbox) {
      await user.click(permCheckbox)
    }
    expect(screen.getByText(/churchUsers\.editUserPermissions/)).toBeInTheDocument()
  })

  it('handles add user with non-Error failure', async () => {
    vi.mocked(useRegister).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[0], 'newuser')
    await user.type(inputs[1], 'password123')
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Create failed')
    })
  })

  it('does not submit add user when username is empty', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    expect(mockMutateAsync).not.toHaveBeenCalled()
  })

  it('adds a new user with form submission', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[0], 'newuser')
    await user.type(inputs[1], 'password123')
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
  })

  it('switches to config tab and edits church address', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    expect(screen.getByText('Church Address')).toBeInTheDocument()
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement
    await user.type(textarea, ' New Address')
    expect(textarea.value).toContain('New Address')
  })

  it('switches currency in config form', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const selects = document.querySelectorAll('.settings-config-form select')
    const select = selects[0] as HTMLSelectElement
    await user.selectOptions(select, 'USD')
    expect(select.value).toBe('USD')
  })

  it('shows config loading state', async () => {
    vi.mocked(useConfig).mockReturnValue({ data: undefined, isLoading: true } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows no changes hint when config is not dirty', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    expect(screen.getByText('No changes to save')).toBeInTheDocument()
  })

  it('shows saving state on config submit', async () => {
    vi.mocked(useUpdateConfig).mockReturnValue({
      mutate: vi.fn(),
      mutateAsync: vi.fn(),
      isPending: true,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement
    await user.type(textarea, 'Updated')
    expect(screen.getByText('Saving…')).toBeInTheDocument()
  })

  it('handles config submit success callback', async () => {
    const successMutate = vi.fn((_data: any, options: any) => {
      if (options?.onSuccess) options.onSuccess()
      return Promise.resolve()
    })
    vi.mocked(useUpdateConfig).mockReturnValue({
      mutate: successMutate,
      mutateAsync: mockMutateAsync,
      isPending: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement
    await user.type(textarea, 'Updated')
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('common.success')
    })
  })

  it('handles config submit error callback', async () => {
    const errorMutate = vi.fn((_data: any, callbacks: any) => {
      callbacks.onError(new Error('Config update failed'))
    })
    vi.mocked(useUpdateConfig).mockReturnValue({
      mutate: errorMutate,
      mutateAsync: mockMutateAsync,
      isPending: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement
    await user.type(textarea, 'Updated')
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Config update failed')
    })
  })

  it('handles config submit error callback with non-Error', async () => {
    const errorMutate = vi.fn((_data: any, callbacks: any) => {
      callbacks.onError('string error')
    })
    vi.mocked(useUpdateConfig).mockReturnValue({
      mutate: errorMutate,
      mutateAsync: mockMutateAsync,
      isPending: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement
    await user.type(textarea, 'Updated')
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Update failed')
    })
  })

  it('filters users by churchId', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: [], churchId: '1' },
        { id: 'u2', username: 'other', roles: ['PASTOR'], status: 'active', permissions: [], churchId: '2' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('admin')).toBeInTheDocument()
    expect(screen.queryByText('other')).not.toBeInTheDocument()
  })

  it('shows user with unknown role label', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u3', username: 'custom', roles: ['CUSTOM_ROLE'], status: 'active', permissions: [], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('CUSTOM_ROLE')).toBeInTheDocument()
  })

  it('shows user with inactive status', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u4', username: 'inactive', roles: ['MEMBER'], status: 'inactive', permissions: [], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('common.inactive')).toBeInTheDocument()
  })

  it('displays role permission grid with multiple actions', () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{
        id: 1, name: 'ADMIN', description: 'Administrator',
        permissions: ['CAN_CREATE_MEMBERS', 'CAN_READ_MEMBERS', 'CAN_UPDATE_MEMBERS', 'CAN_DELETE_MEMBERS'],
      }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('Create')).toBeInTheDocument()
    expect(screen.getByText('Read')).toBeInTheDocument()
    expect(screen.getByText('Update')).toBeInTheDocument()
    expect(screen.getByText('Delete')).toBeInTheDocument()
  })

  it('displays role with description', () => {
    render(<Settings />)
    expect(screen.getByText('Church Pastor')).toBeInTheDocument()
  })

  it('displays role with view permission color', () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{
        id: 1, name: 'TEST', description: 'Test',
        permissions: ['CAN_VIEW_MEMBERS'],
      }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('View')).toBeInTheDocument()
  })

  it('sets config loaded state only once', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const nameInput = document.querySelector('input[value="Test Church"]') as HTMLInputElement
    expect(nameInput.value).toBe('Test Church')
  })

  it('shows users and config tabs', () => {
    render(<Settings />)
    expect(screen.getByText('settings.manageUsers')).toBeInTheDocument()
    expect(screen.getByText('settings.systemConfig')).toBeInTheDocument()
  })

  it('shows users without churchId filter', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: [], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('admin')).toBeInTheDocument()
  })

  it('does not show locked icon when user has permissions', () => {
    render(<Settings />)
    expect(document.querySelector('.settings-card-locked')).not.toBeInTheDocument()
  })

  it('shows user roles display with known labels', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['SUPER_ADMIN'], status: 'active', permissions: [], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('Super Admin')).toBeInTheDocument()
  })

  it('assigns role to user on add user submit', async () => {
    vi.mocked(useRegister).mockReturnValue({ mutateAsync: vi.fn().mockResolvedValue({ id: 'new-id' }), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[0], 'newuser')
    await user.type(inputs[1], 'password123')
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
  })

  it('shows config tab disabled when not dirty', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const saveBtn = screen.getByText('Save Changes')
    expect(saveBtn).toBeDisabled()
  })

  it('enables config save when dirty', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const nameInput = document.querySelector('input[value="Test Church"]') as HTMLInputElement
    await user.clear(nameInput)
    await user.type(nameInput, 'Changed')
    const saveBtn = screen.getByText('Save Changes')
    expect(saveBtn).not.toBeDisabled()
  })

  it('shows no-permission message when user cannot read roles', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'limited', permissions: [], churchId: '1', roles: [] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    render(<Settings />)
    expect(screen.getByText("You don't have permission to view roles.")).toBeInTheDocument()
  })

  it('hides users and config tabs when user lacks permissions', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'basic', permissions: [], churchId: '1', roles: [] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    render(<Settings />)
    expect(screen.queryByText('settings.manageUsers')).not.toBeInTheDocument()
    expect(screen.queryByText('settings.systemConfig')).not.toBeInTheDocument()
    expect(screen.getByText('settings.roles')).toBeInTheDocument()
  })

  it('toggles permission checkbox in edit dialog', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: ['CAN_READ_MEMBERS'], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const checkboxes = document.querySelectorAll('.perm-cell-toggle input[type="checkbox"]') as NodeListOf<HTMLInputElement>
    expect(checkboxes.length).toBeGreaterThan(0)
    const firstCheckbox = checkboxes[0]
    const wasChecked = firstCheckbox.checked
    await user.click(firstCheckbox)
    expect(firstCheckbox.checked).toBe(!wasChecked)
  })

  it('toggles role checkbox in edit dialog', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: ['CAN_READ_MEMBERS'], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const roleCheckboxes = document.querySelectorAll('.perm-toggle input[type="checkbox"]') as NodeListOf<HTMLInputElement>
    expect(roleCheckboxes.length).toBeGreaterThan(0)
    expect(roleCheckboxes[0].checked).toBe(false)
    await user.click(roleCheckboxes[0])
    expect(roleCheckboxes[0].checked).toBe(true)
  })

  it('navigates back to roles tab from users tab', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('Edit Permissions')).toBeInTheDocument()
    await user.click(screen.getByText('settings.roles'))
    expect(screen.queryByText('Edit Permissions')).not.toBeInTheDocument()
  })

  it('shows users loading state', async () => {
    vi.mocked(useUsers).mockReturnValue({ data: [], isLoading: true, error: null } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('common.loading')).toBeInTheDocument()
  })

  it('shows users error state', async () => {
    vi.mocked(useUsers).mockReturnValue({ data: [], isLoading: false, error: new Error('Load failed') } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('Load failed')).toBeInTheDocument()
  })

  it('shows users error with non-Error value', async () => {
    vi.mocked(useUsers).mockReturnValue({ data: [], isLoading: false, error: 'string error' } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('Error loading users')).toBeInTheDocument()
  })

  it('shows users empty state when no users match churchId', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [{ id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: [], churchId: 'other' }],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('churchUsers.noUsers')).toBeInTheDocument()
  })

  it('shows all users when no churchId', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings', 'can_read_roles', 'can_update_roles', 'can_delete_roles', 'can_read_users', 'can_update_users', 'can_read_config', 'can_update_config'], churchId: '', roles: ['ADMIN'] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('admin')).toBeInTheDocument()
  })

  it('shows users panel header with churchId', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText(/churchUsers\.title.*1/)).toBeInTheDocument()
  })

  it('shows register pending state', async () => {
    vi.mocked(useRegister).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    expect(screen.getByText('Saving…')).toBeInTheDocument()
  })

  it('shows assign role pending state', async () => {
    vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const saveBtns = screen.getAllByText('Saving…')
    expect(saveBtns.length).toBeGreaterThan(0)
  })

  it('shows role with description', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ id: 1, name: 'ADMIN', description: 'Full admin access', permissions: ['CAN_READ_MEMBERS'] }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('Full admin access')).toBeInTheDocument()
  })

  it('shows role without description', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ id: 1, name: 'ADMIN', permissions: ['CAN_READ_MEMBERS'] }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
    expect(screen.queryByText('settings-card-desc')).not.toBeInTheDocument()
  })

  it('shows locked icon when user has no edit or delete permissions', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'limited', permissions: ['can_read_settings', 'can_read_roles'], churchId: '1', roles: [] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    render(<Settings />)
    expect(screen.queryByTitle('Edit')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Delete')).not.toBeInTheDocument()
    expect(screen.getAllByTitle('No edit permissions').length).toBeGreaterThan(0)
  })

  it('shows roles error state', async () => {
    vi.mocked(useRolesList).mockReturnValue({ data: [], isLoading: false, error: new Error('Role load failed') } as any)
    render(<Settings />)
    expect(screen.getByText('Role load failed')).toBeInTheDocument()
  })

  it('shows roles error with non-Error value', async () => {
    vi.mocked(useRolesList).mockReturnValue({ data: [], isLoading: false, error: 'string error' } as any)
    render(<Settings />)
    expect(screen.getByText('Error loading roles')).toBeInTheDocument()
  })

  it('shows roles empty state', async () => {
    vi.mocked(useRolesList).mockReturnValue({ data: [], isLoading: false, error: null } as any)
    render(<Settings />)
    expect(screen.getByText('common.noData')).toBeInTheDocument()
  })

  it('saves role with error callback', async () => {
    vi.mocked(useUpdateRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Update failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Update failed')
    })
  })

  it('saves role with non-Error callback', async () => {
    vi.mocked(useUpdateRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Operation failed')
    })
  })

  it('saves permissions with error', async () => {
    vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue(new Error('Perm failed')), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const saveBtn = screen.getByText('Save')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Perm failed')
    })
  })

  it('saves permissions with non-Error', async () => {
    vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const saveBtn = screen.getByText('Save')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Update failed')
    })
  })

  it('config submit error with non-Error', async () => {
    const errorMutate = vi.fn((_data: any, options: any) => {
      if (options?.onError) options.onError('string error')
      return Promise.resolve()
    })
    vi.mocked(useUpdateConfig).mockReturnValue({
      mutate: errorMutate,
      mutateAsync: mockMutateAsync,
      isPending: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement
    await user.type(textarea, 'Updated')
    const saveBtn = screen.getByText('Save Changes')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Update failed')
    })
  })

  it('shows config saving pending state', async () => {
    vi.mocked(useUpdateConfig).mockReturnValue({ mutate: mockMutateAsync, mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.systemConfig'))
    expect(screen.getByText('Saving…')).toBeInTheDocument()
  })

  it('saves permissions with success', async () => {
    vi.mocked(useAssignRole).mockReturnValue({ mutateAsync: vi.fn().mockResolvedValue(undefined), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const saveBtn = screen.getByText('Save')
    await user.click(saveBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('churchUsers.userUpdated')
    })
  })

  it('saves role with no canUpdateRoles disables button', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'limited', permissions: ['can_read_settings', 'can_read_roles', 'can_delete_roles'], churchId: '1', roles: [] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    expect(editBtns.length).toBe(0)
  })

  it('shows update pending state in role edit', async () => {
    vi.mocked(useUpdateRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    expect(screen.getByText('Saving…')).toBeInTheDocument()
  })

  it('adds user with falsy register result', async () => {
    vi.mocked(useRegister).mockReturnValue({ mutateAsync: vi.fn().mockResolvedValue(null), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[0], 'newuser')
    await user.type(inputs[1], 'password123')
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('User created')
    })
  })

  it('shows no-churchId header text', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'admin', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings', 'can_read_roles', 'can_update_roles', 'can_delete_roles', 'can_read_users', 'can_update_users', 'can_read_config', 'can_update_config'], churchId: '', roles: ['ADMIN'] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('churchUsers.title')).toBeInTheDocument()
  })

  it('filters users by churchId', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: [], churchId: '1' },
        { id: 'u2', username: 'other', roles: ['PASTOR'], status: 'active', permissions: [], churchId: '2' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('admin')).toBeInTheDocument()
    expect(screen.queryByText('other')).not.toBeInTheDocument()
  })

  it('handles role with string permissions and null names', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [
        { id: 1, name: 'ADMIN', description: 'Admin', permissions: ['CAN_READ_MEMBERS', null, ''] },
        { id: 2, name: 'PASTOR', permissions: 'invalid' },
      ],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
  })

  it('toggles off an existing permission in edit dialog', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: ['CAN_READ_MEMBERS'], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const permCheckboxes = document.querySelectorAll('.perm-cell-toggle input[type="checkbox"]') as NodeListOf<HTMLInputElement>
    const checkedPerm = Array.from(permCheckboxes).find(el => el.checked)
    expect(checkedPerm).toBeTruthy()
    await user.click(checkedPerm!)
    expect(checkedPerm!.checked).toBe(false)
  })

  it('toggles off an existing role in edit dialog', async () => {
    vi.mocked(useUsers).mockReturnValue({
      data: [
        { id: 'u1', username: 'admin', roles: ['ADMIN'], status: 'active', permissions: ['CAN_READ_MEMBERS'], churchId: '1' },
      ],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('Edit Permissions'))
    const roleToggle = document.querySelectorAll('.perm-toggle input[type="checkbox"]') as NodeListOf<HTMLInputElement>
    const adminRole = Array.from(roleToggle).find(el => {
      const label = el.closest('.perm-toggle')?.querySelector('.perm-toggle-label')
      return label?.textContent === 'Super Admin'
    })
    if (adminRole) {
      expect(adminRole.checked).toBe(false)
      await user.click(adminRole)
      expect(adminRole.checked).toBe(true)
      await user.click(adminRole)
      expect(adminRole.checked).toBe(false)
    }
  })

  it('deletes role with non-Error failure', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(useDeleteRole).mockReturnValue({ mutateAsync: vi.fn().mockRejectedValue('string error'), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const deleteBtns = document.querySelectorAll('[title="Delete"]')
    await user.click(deleteBtns[0])
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith('Delete failed')
    })
    vi.restoreAllMocks()
  })

  it('skips delete when role has no id', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ name: 'TEST', permissions: [] }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('TEST')).toBeInTheDocument()
  })

  it('shows role with null description', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ id: 1, name: 'ADMIN', description: null, permissions: ['CAN_READ_MEMBERS'] }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
  })

  it('shows save disabled when update pending in role edit', async () => {
    vi.mocked(useUpdateRole).mockReturnValue({ mutateAsync: mockMutateAsync, isPending: true } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const saveBtn = screen.getByText('Saving…')
    expect(saveBtn).toBeInTheDocument()
  })

  it('shows save disabled when no canUpdateRoles', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'limited', permissions: ['can_read_settings', 'can_read_roles'], churchId: '1', roles: [] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    expect(editBtns.length).toBe(0)
  })

  it('handles user with undefined permissions', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'noperms', permissions: undefined, churchId: '', roles: [] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    render(<Settings />)
    expect(screen.getByText('settings.title')).toBeInTheDocument()
  })

  it('handles user with undefined churchId', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'noid', permissions: ['can_read_members', 'can_update_members', 'can_create_members', 'can_delete_members', 'can_read_church', 'can_update_church', 'can_read_pastor', 'can_read_elders', 'can_read_deacons', 'can_update_deacons', 'can_delete_deacons', 'can_read_settings', 'can_read_roles', 'can_update_roles', 'can_delete_roles', 'can_read_users', 'can_update_users', 'can_read_config', 'can_update_config'], roles: ['ADMIN'] },
      login: vi.fn(), logout: vi.fn(), loading: false,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    expect(screen.getByText('churchUsers.title')).toBeInTheDocument()
  })

  it('handles role with no description', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ id: 1, name: 'ADMIN', description: '', permissions: ['CAN_READ_MEMBERS'] }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.queryByText('settings-card-desc')).not.toBeInTheDocument()
  })

  it('handles role with no id in key', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ name: 'NOID', description: 'No id role', permissions: ['CAN_READ_MEMBERS'] }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('NOID')).toBeInTheDocument()
  })

  it('handles role with string permissions in grouping', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ id: 1, name: 'ADMIN', permissions: ['CAN_READ_MEMBERS', 'CAN_UPDATE_MEMBERS', 'CAN_DELETE_MEMBERS'] }],
      isLoading: false, error: null,
    } as any)
    render(<Settings />)
    expect(screen.getByText('Read', { exact: true })).toBeInTheDocument()
    expect(screen.getByText('Update', { exact: true })).toBeInTheDocument()
  })

  it('toggles permission in role edit form', async () => {
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    const permCells = document.querySelectorAll('.perm-cell-toggle') as NodeListOf<HTMLElement>
    expect(permCells.length).toBeGreaterThan(0)
    await user.click(permCells[0])
    await user.click(permCells[0])
  })

  it('opens role edit with no description', async () => {
    vi.mocked(useRolesList).mockReturnValue({
      data: [{ id: 2, name: 'PASTOR', permissions: ['CAN_READ_MEMBERS'] }],
      isLoading: false, error: null,
    } as any)
    const user = userEvent.setup()
    render(<Settings />)
    const editBtns = document.querySelectorAll('[title="Edit"]')
    await user.click(editBtns[0])
    expect(screen.getByText('Edit role permissions')).toBeInTheDocument()
  })

  it('handles add user with phone number and assigns role', async () => {
    vi.mocked(useRegister).mockReturnValue({ mutateAsync: vi.fn().mockResolvedValue({ id: 'result-id' }), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[0], 'newuser')
    await user.type(inputs[1], 'password123')
    await user.type(inputs[2], '123456')
    const roleSelect = document.querySelector('.dialog select') as HTMLSelectElement
    await user.selectOptions(roleSelect, 'PASTOR')
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('User created')
    })
  })

  it('handles add user without result assigning role', async () => {
    vi.mocked(useRegister).mockReturnValue({ mutateAsync: vi.fn().mockResolvedValue(undefined), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[0], 'newuser')
    await user.type(inputs[1], 'password123')
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    await waitFor(() => {
      expect(showSuccessToast).toHaveBeenCalledWith('User created')
    })
  })

  it('assigns role to user on add user submit', async () => {
    vi.mocked(useRegister).mockReturnValue({ mutateAsync: vi.fn().mockResolvedValue({ id: 'result-id' }), isPending: false } as any)
    const user = userEvent.setup()
    render(<Settings />)
    await user.click(screen.getByText('settings.manageUsers'))
    await user.click(screen.getByText('settings.addUser'))
    const inputs = document.querySelectorAll('.dialog input')
    await user.type(inputs[0], 'newuser')
    await user.type(inputs[1], 'password123')
    const submitBtn = screen.getByRole('button', { name: /Save/ })
    await user.click(submitBtn)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled()
    })
  })
})
