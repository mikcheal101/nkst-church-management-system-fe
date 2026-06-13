import { useState, useEffect, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { rolesApi, configApi, authApi, type Role, type SystemConfig, type ManagedUser } from '../services/api'

const allPermissions = [
  'members.view', 'members.create', 'members.edit', 'members.delete',
  'contributions.view', 'contributions.create', 'contributions.edit', 'contributions.delete',
  'announcements.view', 'announcements.create', 'announcements.edit', 'announcements.delete',
  'settings.view', 'settings.edit', 'settings:admin',
  'users.view', 'users.create', 'users.edit', 'users.delete',
  'roles.view', 'roles.create', 'roles.edit', 'roles.delete',
  'notifications.view', 'notifications.send',
  'people:read', 'people:write',
  'church:read', 'church:write',
  'contribution:read', 'contribution:write',
  'announcement:read', 'announcement:write',
]

export default function Settings() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'roles' | 'users' | 'config'>('roles')

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">{t('settings.title')}</h2>
          <p className="page-subtitle">{t('settings.description')}</p>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'roles' ? 'active' : ''}`} onClick={() => setActiveTab('roles')}>{t('settings.roles')}</button>
        <button className={`tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>{t('settings.manageUsers')}</button>
        <button className={`tab ${activeTab === 'config' ? 'active' : ''}`} onClick={() => setActiveTab('config')}>{t('settings.systemConfig')}</button>
      </div>

      <div className="tab-content">
        {activeTab === 'roles' && <RolesPanel />}
        {activeTab === 'users' && <UsersPanel />}
        {activeTab === 'config' && <ConfigPanel />}
      </div>
    </div>
  )
}

function RolesPanel() {
  const { t } = useTranslation()
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showDialog, setShowDialog] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [roleName, setRoleName] = useState('')
  const [roleDesc, setRoleDesc] = useState('')
  const [selectedPerms, setSelectedPerms] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadRoles() }, [])

  async function loadRoles() {
    setLoading(true)
    setError('')
    const res = await rolesApi.list()
    if (res.error) setError(res.error)
    else setRoles(res.data || [])
    setLoading(false)
  }

  function togglePerm(perm: string) {
    setSelectedPerms((prev) => prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm])
  }

  function openAdd() {
    setEditingRole(null)
    setRoleName('')
    setRoleDesc('')
    setSelectedPerms([])
    setShowDialog(true)
  }

  function openEdit(role: Role) {
    setEditingRole(role)
    setRoleName(role.name)
    setRoleDesc(role.description || '')
    setSelectedPerms(role.permissions)
    setShowDialog(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!roleName.trim()) return
    setSaving(true)
    const payload = { name: roleName.trim(), description: roleDesc.trim(), permissions: selectedPerms }
    if (editingRole && editingRole.id) {
      const res = await rolesApi.update(editingRole.id, payload)
      if (res.error) setError(res.error)
      else await loadRoles()
    } else {
      const res = await rolesApi.create(payload)
      if (res.error) setError(res.error)
      else await loadRoles()
    }
    setSaving(false)
    setShowDialog(false)
  }

  async function handleDelete(role: Role) {
    if (!role.id) return
    if (!window.confirm(t('common.confirm'))) return
    const res = await rolesApi.delete(role.id)
    if (res.error) setError(res.error)
    else await loadRoles()
  }

  if (loading) return <div className="table-loading">{t('common.loading')}</div>

  return (
    <div>
      <div className="section-header">
        <p className="section-desc">{t('settings.permissions')}</p>
        <button className="btn btn-primary btn-sm" onClick={openAdd}>{t('settings.addRole')}</button>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      {roles.length === 0 && <div className="empty-state">{t('common.noData')}</div>}

      <div className="role-list">
        {roles.map((role) => (
          <div key={role.id || role.name} className="role-card">
            <div className="role-card-header">
              <div>
                <h4>{role.name}</h4>
                {role.description && <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem', marginBottom: 0 }}>{role.description}</p>}
              </div>
              <div className="table-actions">
                <button className="btn btn-sm btn-outline" onClick={() => openEdit(role)}>{t('common.edit')}</button>
                <button className="btn btn-sm btn-outline" onClick={() => handleDelete(role)} style={{ color: 'var(--color-error)', borderColor: 'var(--color-error)' }}>{t('common.delete')}</button>
              </div>
            </div>
            <div className="permission-tags">
              {role.permissions.map((p) => <span key={p} className="permission-tag">{p}</span>)}
            </div>
          </div>
        ))}
      </div>

      {showDialog && (
        <div className="dialog-overlay" onClick={() => setShowDialog(false)}>
          <div className="dialog dialog-lg" onClick={(e) => e.stopPropagation()}>
            <h3>{editingRole ? t('settings.editRole') : t('settings.addRole')}</h3>
            <form onSubmit={handleSubmit} className="dialog-form">
              <div className="form-group">
                <label>{t('settings.roleName')} <span className="required">*</span></label>
                <input value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="e.g. Youth Admin" />
              </div>
              <div className="form-group">
                <label>{t('settings.roleDescription')}</label>
                <input value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} placeholder="Optional description" />
              </div>
              <div className="form-group">
                <label>{t('settings.permissions')}</label>
                <div className="permission-grid">
                  {allPermissions.map((perm) => (
                    <label key={perm} className="permission-checkbox">
                      <input type="checkbox" checked={selectedPerms.includes(perm)} onChange={() => togglePerm(perm)} />
                      <span>{perm}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowDialog(false)}>{t('common.cancel')}</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Users Panel ───

const roleLabels: Record<string, string> = {
  SYSTEM_ADMIN: 'System Admin',
  CHURCH_SUPER_ADMIN: 'Super Admin',
  CHURCH_ADMIN: 'Church Admin',
  PASTOR: 'Pastor',
  FINANCE_ADMIN: 'Finance Admin',
  COMMS_ADMIN: 'Comms Admin',
  MEMBER: 'Member',
}

function UsersPanel() {
  const { t } = useTranslation()
  const { user: currentUser } = useAuth()
  const churchId = currentUser?.churchId ?? ''

  const [users, setUsers] = useState<ManagedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null)
  const [editRoles, setEditRoles] = useState<string[]>([])
  const [editPerms, setEditPerms] = useState<string[]>([])
  const [successMsg, setSuccessMsg] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newRoles, setNewRoles] = useState<string[]>(['MEMBER'])
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadUsers() }, [])

  async function loadUsers() {
    setLoading(true)
    setError('')
    const res = await authApi.listUsers()
    if (res.error) setError(res.error)
    else setUsers(res.data ?? [])
    setLoading(false)
  }

  function openEditPermissions(u: ManagedUser) {
    setEditingUser(u)
    setEditRoles([...u.roles])
    setEditPerms([...u.permissions])
    setSuccessMsg('')
  }

  function toggleEditPerm(perm: string) {
    setEditPerms((prev) => prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm])
  }

  function toggleEditRole(role: string) {
    setEditRoles((prev) => prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role])
  }

  async function savePermissions() {
    if (!editingUser) return
    setSaving(true)
    for (const role of editRoles) {
      const res = await authApi.assignRole(editingUser.id, role)
      if (res.error) setError(res.error)
    }
    setSuccessMsg(t('churchUsers.userUpdated'))
    setEditingUser(null)
    setSaving(false)
  }

  async function handleAddUser(e: FormEvent) {
    e.preventDefault()
    if (!newUsername.trim()) return
    setSaving(true)
    const res = await authApi.register({ username: newUsername.trim(), password: newPassword, phoneNumber: newPhone || undefined, churchId: churchId || undefined })
    if (res.error) setError(res.error)
    else {
      for (const role of newRoles) {
        if (res.data) {
          await authApi.assignRole('', role)
        }
      }
      await loadUsers()
      setShowAdd(false)
      setNewUsername('')
      setNewPassword('')
      setNewPhone('')
      setNewRoles(['MEMBER'])
    }
    setSaving(false)
  }

  const churchUsers = churchId ? users.filter((u) => u.churchId === churchId) : users

  if (loading) return <div className="table-loading">{t('common.loading')}</div>

  return (
    <div>
      <div className="section-header">
        <p className="section-desc">{t('churchUsers.title')}{churchId ? ` — ${churchId}` : ''}</p>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>{t('settings.addUser')}</button>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}
      {successMsg && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{successMsg}</div>}

      <table className="data-table">
        <thead>
          <tr>
            <th>{t('auth.username')}</th>
            <th>{t('churchUsers.roleLabel')}</th>
            <th>{t('common.status')}</th>
            <th>{t('common.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {churchUsers.length === 0 && (
            <tr><td colSpan={4} className="text-center">{t('churchUsers.noUsers')}</td></tr>
          )}
          {churchUsers.map((u) => (
            <tr key={u.id}>
              <td>{u.username}</td>
              <td>{u.roles.map((r) => roleLabels[r] || r).join(', ')}</td>
              <td><span className={`badge ${u.status === 'active' ? 'badge-success' : 'badge-secondary'}`}>{t(`common.${u.status}`)}</span></td>
              <td className="table-actions">
                <button className="btn btn-sm btn-outline" onClick={() => openEditPermissions(u)}>{t('churchUsers.editPermissions')}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editingUser && (
        <div className="dialog-overlay" onClick={() => setEditingUser(null)}>
          <div className="dialog dialog-lg" onClick={(e) => e.stopPropagation()}>
            <h3>{t('churchUsers.editUserPermissions', { username: editingUser.username })}</h3>
            <div className="dialog-form">
              <div className="form-group">
                <label>{t('churchUsers.roleLabel')}</label>
                <div className="permission-grid" style={{ maxHeight: 150 }}>
                  {Object.entries(roleLabels).map(([key, label]) => (
                    <label key={key} className="permission-checkbox">
                      <input type="checkbox" checked={editRoles.includes(key)} onChange={() => toggleEditRole(key)} />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>{t('settings.permissions')}</label>
                <div className="permission-grid">
                  {allPermissions.map((perm) => (
                    <label key={perm} className="permission-checkbox">
                      <input type="checkbox" checked={editPerms.includes(perm)} onChange={() => toggleEditPerm(perm)} />
                      <span>{perm}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setEditingUser(null)}>{t('common.cancel')}</button>
                <button type="button" className="btn btn-primary" onClick={savePermissions} disabled={saving}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="dialog-overlay" onClick={() => setShowAdd(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>{t('settings.addUser')}</h3>
            <form onSubmit={handleAddUser} className="dialog-form">
              <div className="form-group">
                <label>{t('auth.username')} <span className="required">*</span></label>
                <input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>{t('auth.password')} <span className="required">*</span></label>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
              </div>
              <div className="form-group">
                <label>{t('auth.phoneNumber')}</label>
                <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
              </div>
              <div className="form-group">
                <label>{t('churchUsers.roleLabel')}</label>
                <select value={newRoles[0]} onChange={(e) => setNewRoles([e.target.value])}>
                  {Object.entries(roleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>{t('common.cancel')}</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Config Panel ───

function ConfigPanel() {
  const { t } = useTranslation()
  const [form, setForm] = useState<SystemConfig>({ churchName: '', churchAddress: '', defaultCurrency: 'NGN' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    configApi.get().then((res) => {
      if (res.data) setForm(res.data)
      setLoading(false)
    })
  }, [])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    configApi.update(form).then((res) => {
      setSaving(false)
      if (res.error) setMessage({ type: 'error', text: res.error })
      else {
        setMessage({ type: 'success', text: t('common.success') })
        setDirty(false)
      }
    })
  }

  if (loading) return <div className="table-loading">{t('common.loading')}</div>

  return (
    <div>
      {message && (
        <div className={`alert alert-${message.type}`} style={{ marginBottom: '1rem', maxWidth: 480 }}>
          {message.text}
        </div>
      )}
      <form onSubmit={handleSubmit} className="config-form">
        <div className="form-group">
          <label>{t('settings.churchName')}</label>
          <input value={form.churchName} onChange={(e) => { setForm({ ...form, churchName: e.target.value }); setDirty(true); setMessage(null) }} />
        </div>
        <div className="form-group">
          <label>{t('settings.churchAddress')}</label>
          <textarea value={form.churchAddress} onChange={(e) => { setForm({ ...form, churchAddress: e.target.value }); setDirty(true); setMessage(null) }} rows={3} />
        </div>
        <div className="form-group">
          <label>{t('settings.defaultCurrency')}</label>
          <select value={form.defaultCurrency} onChange={(e) => { setForm({ ...form, defaultCurrency: e.target.value }); setDirty(true); setMessage(null) }}>
            <option value="NGN">NGN</option>
            <option value="USD">USD</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
          {saving ? t('common.saving') : t('settings.saveConfig')}
        </button>
      </form>
    </div>
  )
}
