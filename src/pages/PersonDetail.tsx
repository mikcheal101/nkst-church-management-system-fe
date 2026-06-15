import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { usePeopleList, useUpdatePerson, useDeletePerson } from '../hooks/usePeople'
import ConfirmDialog from '../shared/components/ConfirmDialog'

const IconArrowLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
)
const IconEdit = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
)
const IconTrash = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
)
const IconChurch = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a1 1 0 0 0-1 1v2m0 0H8m6 0v16m0 0h4m-4 0H6m0 0H2"/><path d="M4 6h16"/><path d="M10 6v16"/><path d="M14 6v16"/><path d="M7 10h2"/><path d="M15 10h2"/><path d="M7 14h2"/><path d="M15 14h2"/><path d="M7 18h2"/><path d="M15 18h2"/></svg>
)
const IconPhone = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
)
const IconEmail = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
)

const positions: Record<string, string> = {
  pastor: 'Pastor', elder: 'Elder', deacon: 'Deacon', member: 'Member',
}

export default function PersonDetail() {
  const { t } = useTranslation()
  const { type, id } = useParams<{ type: string; id: string }>()
  const navigate = useNavigate()

  const { data: allPeople = [], isLoading } = usePeopleList(
    type && type !== 'member' ? { position: type } : undefined,
  )
  const { data: members = [] } = usePeopleList(
    type === 'member' ? {} : undefined,
  )
  const updateMut = useUpdatePerson()
  const deleteMut = useDeletePerson()

  const people = type === 'member' ? members : allPeople
  const person = people.find((p) => p.id === id)

  const [deleteTarget, setDeleteTarget] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', email: '', phoneNumber: '' })

  function openEdit() {
    if (!person) return
    setEditForm({
      firstName: person.firstName, lastName: person.lastName,
      email: person.email || '', phoneNumber: person.phoneNumber || '',
    })
    setShowEdit(true)
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!person) return
    try {
      await updateMut.mutateAsync({ id: person.id, data: editForm })
      toast.success('Updated')
      setShowEdit(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update')
    }
  }

  async function handleDelete() {
    if (!person) return
    try {
      await deleteMut.mutateAsync(person.id)
      toast.success('Deleted')
      navigate(`/${type === 'member' ? 'members' : type + 's'}`, { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete')
    }
    setDeleteTarget(false)
  }

  if (isLoading) {
    return <div className="page"><div className="cd-loading">{t('common.loading')}</div></div>
  }

  if (!person) {
    return (
      <div className="page">
        <div className="cd-empty">
          <h2>Person not found</h2>
          <button className="btn btn-outline" onClick={() => navigate(-1)}>
            <IconArrowLeft /> Back
          </button>
        </div>
      </div>
    )
  }

  const label = positions[type || 'member'] || 'Person'
  const listPath = `/${type === 'member' ? 'members' : type + 's'}`

  return (
    <div className="page">
      <nav className="cd-breadcrumb">
        <button className="cd-breadcrumb-link" onClick={() => navigate(listPath)}>
          <IconArrowLeft /> {label}s
        </button>
        <span className="cd-breadcrumb-sep">/</span>
        <span className="cd-breadcrumb-current">{person.firstName} {person.lastName}</span>
      </nav>

      <header className="cd-hero">
        <div className="cd-hero-top">
          <div className="cd-hero-avatar">
            {person.firstName.charAt(0)}{person.lastName.charAt(0)}
          </div>
          <div>
            <h1 className="cd-hero-title">{person.firstName} {person.lastName}</h1>
            <span className="cd-hero-badge">{label}</span>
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
        <div className="cd-hero-meta" style={{ marginTop: '1.25rem' }}>
          {person.email && (
            <div className="cd-hero-meta-item">
              <IconEmail />
              <span className="cd-hero-meta-value">{person.email}</span>
            </div>
          )}
          {person.phoneNumber && (
            <div className="cd-hero-meta-item">
              <IconPhone />
              <span className="cd-hero-meta-value">{person.phoneNumber}</span>
            </div>
          )}
          {person.churchId && (
            <div className="cd-hero-meta-item">
              <IconChurch />
              <span className="cd-hero-meta-value">Church #{person.churchId}</span>
            </div>
          )}
        </div>
        <div className="cd-hero-meta" style={{ marginTop: '0.75rem', gap: '0.75rem' }}>
          <div className="cd-hero-meta-item">
            <span className="cd-hero-meta-label">Gender</span>
            <span className="cd-hero-meta-value">{person.gender}</span>
          </div>
          {person.isBaptized !== undefined && (
            <div className="cd-hero-meta-item">
              <span className="cd-hero-meta-label">Baptized</span>
              <span className={`status-badge ${person.isBaptized ? 'status-active' : 'status-inactive'}`}>
                {person.isBaptized ? 'Yes' : 'No'}
              </span>
            </div>
          )}
          {person.isCommunicant !== undefined && (
            <div className="cd-hero-meta-item">
              <span className="cd-hero-meta-label">Communicant</span>
              <span className={`status-badge ${person.isCommunicant ? 'status-active' : 'status-inactive'}`}>
                {person.isCommunicant ? 'Yes' : 'No'}
              </span>
            </div>
          )}
        </div>
      </header>

      {showEdit && (
        <div className="dialog-overlay" onClick={() => setShowEdit(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Edit {label}</h3>
            <form onSubmit={handleEdit} className="dialog-form">
              <div className="form-group">
                <label>First Name <span className="required">*</span></label>
                <input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Last Name <span className="required">*</span></label>
                <input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="tel" value={editForm.phoneNumber} onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })} />
              </div>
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
        title={`Delete this ${label.toLowerCase()}?`}
        message="This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(false)}
        danger
      />
    </div>
  )
}
