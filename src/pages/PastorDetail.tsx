import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { usePastor, useUpdatePastor, useDeletePastor, usePastorRoles } from '../hooks/usePeople'
import { useAllChurches } from '../hooks/useChurches'
import ConfirmDialog from '../shared/components/ConfirmDialog'
import type { Person } from '../services/api'

const IconArrowLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
)
const IconEdit = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
)
const IconTrash = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
)
const IconPhone = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
)
const IconEmail = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
)
const IconChurch = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a1 1 0 0 0-1 1v2m0 0H8m6 0v16m0 0h4m-4 0H6m0 0H2"/><path d="M4 6h16"/><path d="M10 6v16"/><path d="M14 6v16"/><path d="M7 10h2"/><path d="M15 10h2"/><path d="M7 14h2"/><path d="M15 14h2"/><path d="M7 18h2"/><path d="M15 18h2"/></svg>
)
const IconRole = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
)
const IconGender = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
)

interface EditForm {
  firstName: string
  lastName: string
  middleName: string
  email: string
  phoneNumber: string
  gender: string
  pastorRoleId: number | ''
  churchId: number | ''
}

export default function PastorDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: pastor, isLoading } = usePastor(id)
  const { data: roles = [] } = usePastorRoles()
  const { data: churchPage } = useAllChurches()
  const updateMut = useUpdatePastor()
  const deleteMut = useDeletePastor()

  const [showEdit, setShowEdit] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(false)
  const [editForm, setEditForm] = useState<EditForm>({
    firstName: '', lastName: '', middleName: '', email: '', phoneNumber: '',
    gender: 'Male', pastorRoleId: '', churchId: '',
  })

  function openEdit() {
    if (!pastor) return
    setEditForm({
      firstName: pastor.firstName, lastName: pastor.lastName,
      middleName: pastor.middleName || '',
      email: pastor.email || '', phoneNumber: pastor.phoneNumber || '',
      gender: pastor.gender || 'Male',
      pastorRoleId: pastor.pastorRoleId ?? '',
      churchId: pastor.churchId ? Number(pastor.churchId) : '',
    })
    setShowEdit(true)
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!pastor) return
    try {
      await updateMut.mutateAsync({
        id: pastor.id,
        data: {
          ...editForm,
          pastorRoleId: editForm.pastorRoleId !== '' ? Number(editForm.pastorRoleId) : undefined,
          churchId: editForm.churchId !== '' ? String(editForm.churchId) : undefined,
        },
      })
      toast.success('Pastor updated')
      setShowEdit(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update')
    }
  }

  async function handleDelete() {
    if (!pastor) return
    try {
      await deleteMut.mutateAsync(pastor.id)
      toast.success('Pastor deleted')
      navigate('/pastors', { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete')
    }
    setDeleteTarget(false)
  }

  if (isLoading) {
    return (
      <div className="page">
        <div className="cd-loading">Loading…</div>
      </div>
    )
  }

  if (!pastor) {
    return (
      <div className="page">
        <div className="cd-empty">
          <h2>Pastor not found</h2>
          <button className="btn btn-outline" onClick={() => navigate('/pastors')}>
            <IconArrowLeft /> Back to Pastors
          </button>
        </div>
      </div>
    )
  }

  const initials = `${pastor.firstName.charAt(0)}${pastor.lastName.charAt(0)}`
  const genderSymbol = pastor.gender === 'Male' ? '♂' : pastor.gender === 'Female' ? '♀' : ''

  return (
    <div className="page">
      <nav className="cd-breadcrumb">
        <button className="cd-breadcrumb-link" onClick={() => navigate('/pastors')}>
          <IconArrowLeft /> Pastors
        </button>
        <span className="cd-breadcrumb-sep">/</span>
        <span className="cd-breadcrumb-current">{pastor.firstName} {pastor.lastName}</span>
      </nav>

      {/* Hero card */}
      <header className="cd-hero">
        <div className="cd-hero-top">
          <div className="cd-hero-avatar">
            {initials}
          </div>
          <div style={{ flex: 1 }}>
            <h1 className="cd-hero-title">
              {pastor.firstName} {pastor.middleName ? `${pastor.middleName} ` : ''}{pastor.lastName}
            </h1>
            <span className="cd-hero-badge">{pastor.position || 'Pastor'}</span>
          </div>
          <div className="cd-hero-actions">
            <button className="btn btn-outline btn-sm" onClick={openEdit}>
              <IconEdit /> Edit
            </button>
            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(true)}>
              <IconTrash /> Delete
            </button>
          </div>
        </div>

        <div style={{ height: 1, background: 'var(--color-border)', margin: '1.25rem 0' }} />

        <div className="pd-grid">
          <div className="pd-grid-item">
            <div className="pd-grid-icon"><IconEmail /></div>
            <div>
              <div className="cd-hero-meta-label">Email</div>
              <div className="cd-hero-meta-value">{pastor.email || '—'}</div>
            </div>
          </div>
          <div className="pd-grid-item">
            <div className="pd-grid-icon"><IconPhone /></div>
            <div>
              <div className="cd-hero-meta-label">Phone</div>
              <div className="cd-hero-meta-value">{pastor.phoneNumber || '—'}</div>
            </div>
          </div>
          <div className="pd-grid-item">
            <div className="pd-grid-icon"><IconGender /></div>
            <div>
              <div className="cd-hero-meta-label">Gender</div>
              <div className="cd-hero-meta-value">{genderSymbol} {pastor.gender || '—'}</div>
            </div>
          </div>
          <div className="pd-grid-item">
            <div className="pd-grid-icon"><IconRole /></div>
            <div>
              <div className="cd-hero-meta-label">Role</div>
              <div className="cd-hero-meta-value">{pastor.position || '—'}</div>
            </div>
          </div>
          <div className="pd-grid-item">
            <div className="pd-grid-icon"><IconChurch /></div>
            <div>
              <div className="cd-hero-meta-label">Church</div>
              <div className="cd-hero-meta-value">{pastor.churchName || '—'}</div>
            </div>
          </div>
        </div>
      </header>

      {/* Edit dialog */}
      {showEdit && (
        <div className="dialog-overlay" onClick={() => setShowEdit(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Edit Pastor</h3>
            <form onSubmit={handleEdit} className="dialog-form">
              <div className="form-row">
                <div className="form-group"><label>First Name <span className="required">*</span></label><input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} /></div>
                <div className="form-group"><label>Last Name <span className="required">*</span></label><input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Middle Name</label><input value={editForm.middleName} onChange={(e) => setEditForm({ ...editForm, middleName: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Email</label><input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></div>
                <div className="form-group"><label>Phone</label><input type="tel" value={editForm.phoneNumber} onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Gender</label><select value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}><option value="Male">Male</option><option value="Female">Female</option></select></div>
                <div className="form-group"><label>Pastor Role</label><select value={editForm.pastorRoleId} onChange={(e) => setEditForm({ ...editForm, pastorRoleId: e.target.value ? Number(e.target.value) : '' })}><option value="">Select role…</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Church</label><select value={editForm.churchId} onChange={(e) => setEditForm({ ...editForm, churchId: e.target.value ? Number(e.target.value) : '' })}><option value="">Select church…</option>{(churchPage?.content ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowEdit(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={updateMut.isPending}>
                  {updateMut.isPending ? '…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget}
        title="Delete this pastor?"
        message="This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(false)}
        danger
      />
    </div>
  )
}
