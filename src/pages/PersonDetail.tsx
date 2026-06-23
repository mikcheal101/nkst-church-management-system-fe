import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePerson, useUpdatePerson, useDeletePerson } from '../hooks/usePeople'
import { useAllChurches } from '../hooks/useChurches'
import { showSuccessToast, showErrorToast, showConfirm } from '../shared/utils/swal'

const IconArrowLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
)
const IconEdit = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
)
const IconTrash = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
)
const IconPhone = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
)
const IconEmail = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
)
const IconUser = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
)
const IconChurch = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M9 22V8l6 14"/><path d="M9 8h6"/></svg>
)
const IconCross = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
)

export default function PersonDetail() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: person, isLoading } = usePerson(id)
  const { data: churchesPage } = useAllChurches()
  const churches = churchesPage?.content ?? []
  const updateMut = useUpdatePerson()
  const deleteMut = useDeletePerson()

  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState({
    firstName: '', lastName: '', middleName: '', emailAddress: '', tel: '',
    gender: 'MALE', churchId: '', isBaptised: false,
    serialNumber: '', dateOfBaptism: '', worshipCenter: '',
    bibleVerse: '', baptisedBy: '', address: '', remark: '',
  })

  function openEdit() {
    if (!person) return
    setEditForm({
      firstName: person.firstName, lastName: person.lastName,
      middleName: person.middleName || '',
      emailAddress: person.emailAddress || '', tel: person.tel || '',
      gender: person.gender, churchId: person.church ? String(person.church.id) : person.churchId ? String(person.churchId) : '',
      isBaptised: person.isBaptised ?? person.baptised ?? false,
      serialNumber: person.baptismRecord?.serialNumber != null ? String(person.baptismRecord.serialNumber) : '',
      dateOfBaptism: person.baptismRecord?.dateOfBaptism || '',
      worshipCenter: person.baptismRecord?.worshipCenter || '',
      bibleVerse: person.baptismRecord?.bibleVerse || '',
      baptisedBy: person.baptismRecord?.baptizedBy || '',
      address: person.baptismRecord?.address || '',
      remark: person.baptismRecord?.remark || '',
    })
    setShowEdit(true)
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!person) return
    if (!editForm.churchId.trim()) { showErrorToast('Church is required'); return }
    const payload: Record<string, unknown> = {
      firstName: editForm.firstName, lastName: editForm.lastName,
      middleName: editForm.middleName || null,
      emailAddress: editForm.emailAddress, tel: editForm.tel,
      gender: editForm.gender, churchId: Number(editForm.churchId),
      isBaptised: editForm.isBaptised,
    }
    if (editForm.isBaptised) {
      payload.serialNumber = editForm.serialNumber ? Number(editForm.serialNumber) : null
      payload.dateOfBaptism = editForm.dateOfBaptism ? new Date(editForm.dateOfBaptism).toISOString() : null
      payload.worshipCenter = editForm.worshipCenter || null
      payload.bibleVerse = editForm.bibleVerse || null
      payload.baptisedBy = editForm.baptisedBy || null
      payload.address = editForm.address || null
      payload.remark = editForm.remark || null
    }
    try {
      await updateMut.mutateAsync({ id: person.id, data: payload as any })
      showSuccessToast('Updated')
      setShowEdit(false)
    } catch (err) {
      showErrorToast(err instanceof Error ? err.message : 'Failed to update')
    }
  }

  async function handleDelete() {
    if (!person) return
    const confirmed = await showConfirm({ title: 'Delete this member?', text: 'This action cannot be undone.', danger: true })
    if (!confirmed) return
    try {
      await deleteMut.mutateAsync(person.id)
      showSuccessToast('Deleted')
      navigate('/members', { replace: true })
    } catch (err) {
      showErrorToast(err instanceof Error ? err.message : 'Failed to delete')
    }
  }

  if (isLoading) {
    return (
      <div className="page">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem 1rem', color: 'var(--color-text-muted)', fontSize: '0.9375rem' }}>
          <span className="spinner" style={{ borderColor: 'var(--color-border)', borderTopColor: 'var(--color-primary)' }}></span>
          <span style={{ marginLeft: '0.75rem' }}>{t('common.loading')}</span>
        </div>
      </div>
    )
  }

  if (!person) {
    return (
      <div className="page">
        <div className="cd-empty">
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem', opacity: 0.3 }}>404</div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--color-text)', marginBottom: '0.25rem' }}>Member not found</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>The member you're looking for doesn't exist or has been removed.</p>
          <button className="btn btn-outline" onClick={() => navigate('/members')}><IconArrowLeft /> Back to Members</button>
        </div>
      </div>
    )
  }

  const isBaptised = person.isBaptised ?? person.baptised ?? false
  const church = person.church ?? churches.find((c) => String(c.id) === person.churchId)
  const label = 'Member'
  const rec = person.baptismRecord

  function renderEditForm() {
    return (
      <div className="mf-overlay" onClick={() => setShowEdit(false)}>
        <div className="mf-dialog" onClick={(e) => e.stopPropagation()}>
          <div className="mf-header">
            <div className="mf-header-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </div>
            <div className="mf-header-text">
              <h3 className="mf-header-title">Edit {label}</h3>
              <p className="mf-header-sub">Update member information</p>
            </div>
            <button type="button" className="mf-close" onClick={() => setShowEdit(false)} aria-label="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <form onSubmit={handleEdit}>
            <div className="mf-body">
              <div className="mf-section">
                <div className="mf-section-title"><IconUser /> Personal Information</div>
                <div className="mf-grid">
                  <div className="mf-field">
                    <label className="mf-label">First Name <span className="required">*</span></label>
                    <input className="mf-input" value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
                  </div>
                  <div className="mf-field">
                    <label className="mf-label">Last Name <span className="required">*</span></label>
                    <input className="mf-input" value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
                  </div>
                  <div className="mf-field">
                    <label className="mf-label">Middle Name</label>
                    <input className="mf-input" value={editForm.middleName} onChange={(e) => setEditForm({ ...editForm, middleName: e.target.value })} placeholder="Optional" />
                  </div>
                  <div className="mf-field">
                    <label className="mf-label">Gender <span className="required">*</span></label>
                    <select className="mf-input" value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="mf-section">
                <div className="mf-section-title"><IconPhone /> Contact Details</div>
                <div className="mf-grid">
                  <div className="mf-field">
                    <label className="mf-label">Email <span className="required">*</span></label>
                    <input className="mf-input" type="email" value={editForm.emailAddress} onChange={(e) => setEditForm({ ...editForm, emailAddress: e.target.value })} />
                  </div>
                  <div className="mf-field">
                    <label className="mf-label">Phone <span className="required">*</span></label>
                    <input className="mf-input" type="tel" value={editForm.tel} onChange={(e) => setEditForm({ ...editForm, tel: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="mf-section">
                <div className="mf-section-title"><IconChurch /> Church & Status</div>
                <div className="mf-grid">
                  <div className="mf-field">
                    <label className="mf-label">Church <span className="required">*</span></label>
                    <select className="mf-input" value={editForm.churchId} onChange={(e) => setEditForm({ ...editForm, churchId: e.target.value })}>
                      <option value="">Select a church…</option>
                      {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="mf-field">
                    <label className="mf-label">Status</label>
                    <div className="mf-toggle-wrap">
                      <label className="mf-toggle">
                        <input type="checkbox" checked={editForm.isBaptised} onChange={(e) => setEditForm({ ...editForm, isBaptised: e.target.checked })} />
                        <span className="mf-toggle-slider"></span>
                      </label>
                      <span className="mf-toggle-label">Communicant Member</span>
                      <span className="mf-toggle-hint">{editForm.isBaptised ? 'Yes' : 'No'}</span>
                    </div>
                  </div>
                </div>
              </div>
              {editForm.isBaptised && (
                <div className="mf-section">
                  <div className="mf-section-title"><IconCross /> Baptism Details</div>
                  <div className="mf-grid">
                    <div className="mf-field">
                      <label className="mf-label">Serial Number <span className="required">*</span></label>
                      <input className="mf-input" type="number" value={editForm.serialNumber} onChange={(e) => setEditForm({ ...editForm, serialNumber: e.target.value })} placeholder="e.g. 1001" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Date of Baptism <span className="required">*</span></label>
                      <input className="mf-input" type="date" max={new Date().toISOString().split('T')[0]} value={editForm.dateOfBaptism} onChange={(e) => setEditForm({ ...editForm, dateOfBaptism: e.target.value })} />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Worship Center <span className="required">*</span></label>
                      <input className="mf-input" value={editForm.worshipCenter} onChange={(e) => setEditForm({ ...editForm, worshipCenter: e.target.value })} placeholder="NKST Headquarters" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Bible Verse <span className="required">*</span></label>
                      <input className="mf-input" value={editForm.bibleVerse} onChange={(e) => setEditForm({ ...editForm, bibleVerse: e.target.value })} placeholder="Matthew 28:19" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Baptized By <span className="required">*</span></label>
                      <input className="mf-input" value={editForm.baptisedBy} onChange={(e) => setEditForm({ ...editForm, baptisedBy: e.target.value })} placeholder="Rev. John Doe" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Address</label>
                      <input className="mf-input" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} placeholder="Baptism location" />
                    </div>
                    <div className="mf-field full">
                      <label className="mf-label">Remark</label>
                      <textarea className="mf-input" rows={2} value={editForm.remark} onChange={(e) => setEditForm({ ...editForm, remark: e.target.value })} placeholder="Additional notes…" style={{ resize: 'vertical' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="mf-footer">
              <button type="button" className="mf-btn mf-btn-cancel" onClick={() => setShowEdit(false)}>Cancel</button>
              <button type="submit" className="mf-btn mf-btn-save" disabled={updateMut.isPending}>
                {updateMut.isPending && <span className="mf-spinner"></span>}
                {updateMut.isPending ? 'Saving…' : 'Update Member'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="page" style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* Breadcrumb */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', fontSize: '0.8125rem' }}>
        <button onClick={() => navigate('/members')} style={{ border: 'none', background: 'none', color: 'var(--color-primary)', fontWeight: 500, cursor: 'pointer', padding: 0, display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
          <IconArrowLeft /> Members
        </button>
        <span style={{ color: 'var(--color-text-muted)' }}>/</span>
        <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>{person.firstName} {person.lastName}</span>
      </nav>

      {/* Profile hero */}
      <div style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        padding: '2rem 2rem 1.75rem',
        marginBottom: '1.5rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: '1.375rem', fontWeight: 700,
            flexShrink: 0, boxShadow: '0 2px 8px rgba(139,26,26,0.25)',
          }}>
            {person.firstName.charAt(0)}{person.lastName.charAt(0)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: '1.375rem', fontWeight: 700, margin: 0, color: 'var(--color-text)', lineHeight: 1.3 }}>
              {person.firstName} {person.lastName}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                padding: '0.125rem 0.5rem', borderRadius: 999, fontSize: '0.6875rem', fontWeight: 600,
                background: 'color-mix(in srgb, var(--color-primary) 10%, transparent)',
                color: 'var(--color-primary)',
              }}>{label}</span>
              <span className={`status-badge ${isBaptised ? 'status-active' : 'status-inactive'}`}>
                {isBaptised ? 'Communicant Member' : 'Non Communicant Member'}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
            <button className="btn btn-outline btn-sm" onClick={openEdit}><IconEdit /> Edit</button>
            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-error)' }} onClick={handleDelete}><IconTrash /> Delete</button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)' }}>
          {person.emailAddress && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              <IconEmail />
              <span style={{ color: 'var(--color-text)' }}>{person.emailAddress}</span>
            </div>
          )}
          {person.tel && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              <IconPhone />
              <span style={{ color: 'var(--color-text)' }}>{person.tel}</span>
            </div>
          )}
          {church && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              <IconChurch />
              <span style={{ color: 'var(--color-text)' }}>{church.name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Info cards grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {/* Personal Information */}
        <div className="detail-card">
          <div className="detail-card-header" style={{ marginBottom: '0.75rem' }}>
            <IconUser />
            <div>
              <div className="detail-card-title">Personal Information</div>
            </div>
          </div>
          <div className="detail-grid" style={{ gap: '0.5rem' }}>
            <div className="detail-item">
              <span className="detail-label">Full Name</span>
              <span className="detail-value">{[person.firstName, person.middleName, person.lastName].filter(Boolean).join(' ')}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Gender</span>
              <span className="detail-value" style={{ textTransform: 'capitalize' }}>{person.gender?.toLowerCase()}</span>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="detail-card">
          <div className="detail-card-header" style={{ marginBottom: '0.75rem' }}>
            <IconEmail />
            <div>
              <div className="detail-card-title">Contact</div>
            </div>
          </div>
          <div className="detail-grid" style={{ gap: '0.5rem' }}>
            {person.emailAddress ? (
              <div className="detail-item">
                <span className="detail-label">Email</span>
                <span className="detail-value">{person.emailAddress}</span>
              </div>
            ) : (
              <div className="detail-item">
                <span className="detail-label">Email</span>
                <span className="detail-value muted">Not provided</span>
              </div>
            )}
            {person.tel ? (
              <div className="detail-item">
                <span className="detail-label">Phone</span>
                <span className="detail-value">{person.tel}</span>
              </div>
            ) : (
              <div className="detail-item">
                <span className="detail-label">Phone</span>
                <span className="detail-value muted">Not provided</span>
              </div>
            )}
          </div>
        </div>

        {/* Church & Status */}
        <div className="detail-card">
          <div className="detail-card-header" style={{ marginBottom: '0.75rem' }}>
            <IconChurch />
            <div>
              <div className="detail-card-title">Church & Status</div>
            </div>
          </div>
          <div className="detail-grid" style={{ gap: '0.5rem' }}>
            <div className="detail-item">
              <span className="detail-label">Church</span>
              <span className="detail-value">{church?.name || '—'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Status</span>
              <span className={`status-badge ${isBaptised ? 'status-active' : 'status-inactive'}`}>
                {isBaptised ? 'Communicant Member' : 'Non Communicant Member'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Baptism Details (if baptized) */}
      {isBaptised && rec && (
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.5rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}>
          <div className="detail-card-header" style={{ marginBottom: '1rem' }}>
            <IconCross />
            <div>
              <div className="detail-card-title">Baptism Details</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1.25rem' }}>
            {rec.serialNumber != null && (
              <div className="detail-item">
                <span className="detail-label">Serial Number</span>
                <span className="detail-value">{rec.serialNumber}</span>
              </div>
            )}
            {rec.dateOfBaptism && (
              <div className="detail-item">
                <span className="detail-label">Date of Baptism</span>
                <span className="detail-value">{new Date(rec.dateOfBaptism).toLocaleDateString()}</span>
              </div>
            )}
            {rec.worshipCenter && (
              <div className="detail-item">
                <span className="detail-label">Worship Center</span>
                <span className="detail-value">{rec.worshipCenter}</span>
              </div>
            )}
            {rec.bibleVerse && (
              <div className="detail-item">
                <span className="detail-label">Bible Verse</span>
                <span className="detail-value">{rec.bibleVerse}</span>
              </div>
            )}
            {rec.baptizedBy && (
              <div className="detail-item">
                <span className="detail-label">Baptized By</span>
                <span className="detail-value">{rec.baptizedBy}</span>
              </div>
            )}
            {rec.address && (
              <div className="detail-item">
                <span className="detail-label">Address</span>
                <span className="detail-value">{rec.address}</span>
              </div>
            )}
            {rec.remark && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="detail-label">Remark</span>
                <span className="detail-value">{rec.remark}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Form Dialog */}
      {showEdit && renderEditForm()}
    </div>
  )
}
