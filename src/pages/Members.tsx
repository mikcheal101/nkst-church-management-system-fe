// Members list page. Fetches church members from `/api/v1/members`, supporting search, role/status filter, and CRUD.

import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePeopleList, useCreatePerson, useUpdatePerson, useDeletePerson } from '../hooks/usePeople'
import { useAllChurches } from '../hooks/useChurches'
import { showSuccessToast, showErrorToast, showConfirm } from '../shared/utils/swal'
import type { Person } from '../services/api'

const IconPlus = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
)
const IconSearch = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
)
const IconX = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
)
const IconEye = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
)
const IconEdit = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
)
const IconTrash = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
)

interface FormData {
  firstName: string; lastName: string; middleName: string
  emailAddress: string; tel: string; gender: string
  address: string; isBaptised: boolean; churchId: string
  // Baptism details
  serialNumber: string; dateOfBaptism: string; worshipCenter: string
  bibleVerse: string; baptisedBy: string; remark: string
}
const emptyForm: FormData = {
  firstName: '', lastName: '', middleName: '', emailAddress: '', tel: '',
  gender: 'MALE', address: '', isBaptised: false, churchId: '',
  serialNumber: '', dateOfBaptism: '', worshipCenter: '',
  bibleVerse: '', baptisedBy: '', remark: '',
}
const PAGE_SIZE = 10

export default function Members() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const { data: pageResponse, isLoading } = usePeopleList({ page, size: PAGE_SIZE })
  const { data: churchesPage } = useAllChurches()
  const churches = churchesPage?.content ?? []
  const all = pageResponse?.content ?? []
  const totalPages = pageResponse?.totalPages ?? 1
  const totalElements = (pageResponse?.totalElements ?? 0) || all.length
  const createMut = useCreatePerson()
  const updateMut = useUpdatePerson()
  const deleteMut = useDeletePerson()

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)

  const tabbed = all
  const filtered = query.trim()
    ? tabbed.filter((p) =>
        `${p.firstName} ${p.lastName} ${p.emailAddress ?? ''} ${p.tel ?? ''}`.toLowerCase().includes(query.toLowerCase()),
      )
    : tabbed
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered

  function openCreate() { setEditing(null); setForm(emptyForm); setShowForm(true) }
  function openEdit(p: Person) {
    setEditing(p)
    setForm({
      firstName: p.firstName, lastName: p.lastName, middleName: p.middleName || '',
      emailAddress: p.emailAddress || '', tel: p.tel || '',
      gender: p.gender, address: p.baptismRecord?.address || '',
      isBaptised: p.isBaptised ?? p.baptised ?? false,       churchId: p.church ? String(p.church.id) : p.churchId ? String(p.churchId) : '',
      serialNumber: p.baptismRecord?.serialNumber != null ? String(p.baptismRecord.serialNumber) : '',
      dateOfBaptism: p.baptismRecord?.dateOfBaptism || '',
      worshipCenter: p.baptismRecord?.worshipCenter || '',
      bibleVerse: p.baptismRecord?.bibleVerse || '',
      baptisedBy: p.baptismRecord?.baptizedBy || '',
      remark: p.baptismRecord?.remark || '',
    })
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim()) { showErrorToast('Name is required'); return }
    if (!form.tel.trim()) { showErrorToast('Phone number is required'); return }
    if (!form.emailAddress.trim()) { showErrorToast('Email is required'); return }
    if (!form.churchId.trim()) { showErrorToast('Church is required'); return }
    const payload: Record<string, unknown> = {
      firstName: form.firstName, lastName: form.lastName, middleName: form.middleName || null,
      emailAddress: form.emailAddress, tel: form.tel, gender: form.gender,
      churchId: Number(form.churchId), isBaptised: form.isBaptised,
    }
    if (form.isBaptised) {
      payload.serialNumber = form.serialNumber ? Number(form.serialNumber) : null
      payload.dateOfBaptism = form.dateOfBaptism ? new Date(form.dateOfBaptism).toISOString() : null
      payload.worshipCenter = form.worshipCenter || null
      payload.bibleVerse = form.bibleVerse || null
      payload.baptisedBy = form.baptisedBy || null
      payload.address = form.address || null
      payload.remark = form.remark || null
    }
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, data: payload as any })
        showSuccessToast(t('members.updateSuccess'))
      } else {
        await createMut.mutateAsync(payload as any)
        showSuccessToast(t('members.createSuccess'))
      }
      setShowForm(false)
    } catch (err) { showErrorToast(err instanceof Error ? err.message : 'Operation failed') }
  }

  async function handleDelete(target: Person) {
    const confirmed = await showConfirm({ title: t('members.confirmDelete'), text: t('members.deleteWarning'), danger: true })
    if (!confirmed) return
    try { await deleteMut.mutateAsync(target.id); showSuccessToast(t('members.deleteSuccess')) }
    catch (err) { showErrorToast(err instanceof Error ? err.message : 'Delete failed') }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">{t('members.title')}</h2>
          <p className="page-subtitle">{t('members.description')}</p>
        </div>
        <button className="btn btn-create" onClick={openCreate}><IconPlus /> {t('members.addMember')}</button>
      </div>

      <div className="crud-table-toolbar">
        <div className="crud-search">
          <IconSearch />
          <input type="text" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0) }} placeholder="Search members…" />
          {query && <button className="crud-search-clear" onClick={() => setQuery('')}><IconX /></button>}
        </div>
      </div>

      <div className="crud-table-wrap">
        <table className="crud-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Gender</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={7} className="crud-empty">Loading…</td></tr>}
            {!isLoading && paged.length === 0 && <tr><td colSpan={7} className="crud-empty">No members found</td></tr>}
            {paged.map((p, i) => (
              <tr key={p.id}>
                <td>{safePage * PAGE_SIZE + i + 1}</td>
                <td className="crud-name-cell">
                  <span className="crud-name-cell-inner">
                    <span className="crud-avatar-sm">{p.firstName.charAt(0)}{p.lastName.charAt(0)}</span>
                    {p.firstName} {p.lastName}
                  </span>
                </td>
                <td>{p.emailAddress || '—'}</td>
                <td>{p.tel || '—'}</td>
                <td><span className="crud-gender">{p.gender}</span></td>
                <td>
                  <span className={`status-badge ${(p.isBaptised ?? p.baptised) ? 'status-active' : 'status-inactive'}`}>
                    {(p.isBaptised ?? p.baptised) ? 'Communicant Member' : 'Non Communicant Member'}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button className="table-action-btn" onClick={() => navigate(`/members/${p.id}`)} title="View"><IconEye /></button>
                    <button className="table-action-btn" onClick={() => openEdit(p)} title="Edit"><IconEdit /></button>
                    <button className="table-action-btn" style={{ color: 'var(--color-error)' }} onClick={() => handleDelete(p)} title="Delete"><IconTrash /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination pagination-right">
        <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || safePage === 0} onClick={() => setPage(0)}>«</button>
        <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || safePage === 0} onClick={() => setPage(safePage - 1)}>‹</button>
        {Array.from({ length: totalPages }, (_, i) => i)
          .filter((i) => totalPages <= 1 || i === 0 || i === totalPages - 1 || Math.abs(i - safePage) <= 1)
          .map((i, idx, arr) => (
            <span key={i} style={{ display: 'contents' }}>
              {totalPages > 1 && idx > 0 && arr[idx - 1] !== i - 1 && <span className="pagination-ellipsis">…</span>}
              <button className={`btn btn-sm ${i === safePage ? 'btn-primary' : 'btn-outline'}`} disabled={totalPages <= 1} onClick={() => setPage(i)}>{i + 1}</button>
            </span>
          ))}
        <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || safePage >= totalPages - 1} onClick={() => setPage(safePage + 1)}>›</button>
        <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || safePage >= totalPages - 1} onClick={() => setPage(totalPages - 1)}>»</button>
        <span className="pagination-info">{totalElements} record{totalElements !== 1 ? 's' : ''}</span>
      </div>

      {showForm && (
        <div className="mf-overlay" onClick={() => setShowForm(false)}>
          <div className="mf-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="mf-header">
              <div className="mf-header-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <div className="mf-header-text">
                <h3 className="mf-header-title">{editing ? 'Edit Member' : 'Add Member'}</h3>
                <p className="mf-header-sub">{editing ? 'Update member information' : 'Register a new church member'}</p>
              </div>
              <button type="button" className="mf-close" onClick={() => setShowForm(false)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mf-body">
                {/* Personal Information */}
                <div className="mf-section">
                  <div className="mf-section-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    Personal Information
                  </div>
                  <div className="mf-grid">
                    <div className="mf-field">
                      <label className="mf-label">First Name <span className="required">*</span></label>
                      <input className="mf-input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="John" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Last Name <span className="required">*</span></label>
                      <input className="mf-input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Doe" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Middle Name</label>
                      <input className="mf-input" value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} placeholder="Optional" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Gender <span className="required">*</span></label>
                      <select className="mf-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Contact Details */}
                <div className="mf-section">
                  <div className="mf-section-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    Contact Details
                  </div>
                  <div className="mf-grid">
                    <div className="mf-field">
                      <label className="mf-label">Email <span className="required">*</span></label>
                      <input className="mf-input" type="email" value={form.emailAddress} onChange={(e) => setForm({ ...form, emailAddress: e.target.value })} placeholder="john@example.com" />
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Phone <span className="required">*</span></label>
                      <input className="mf-input" type="tel" value={form.tel} onChange={(e) => setForm({ ...form, tel: e.target.value })} placeholder="+234 801 234 5678" />
                    </div>
                  </div>
                </div>

                {/* Church & Status */}
                <div className="mf-section">
                  <div className="mf-section-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M9 22V8l6 14"/><path d="M9 8h6"/></svg>
                    Church & Status
                  </div>
                  <div className="mf-grid">
                    <div className="mf-field">
                      <label className="mf-label">Church <span className="required">*</span></label>
                      <select className="mf-input" value={form.churchId} onChange={(e) => setForm({ ...form, churchId: e.target.value })}>
                        <option value="">Select a church…</option>
                        {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Status</label>
                      <div className="mf-toggle-wrap">
                        <label className="mf-toggle">
                          <input type="checkbox" checked={form.isBaptised} onChange={(e) => setForm({ ...form, isBaptised: e.target.checked })} />
                          <span className="mf-toggle-slider"></span>
                        </label>
                        <span className="mf-toggle-label">Communicant Member</span>
                        <span className="mf-toggle-hint">{form.isBaptised ? 'Yes' : 'No'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Baptism Details (shown only when baptized) */}
                {form.isBaptised && (
                  <div className="mf-section">
                    <div className="mf-section-title">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="6"/></svg>
                      Baptism Details
                    </div>
                    <div className="mf-grid">
                      <div className="mf-field">
                        <label className="mf-label">Serial Number <span className="required">*</span></label>
                        <input className="mf-input" type="number" value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} placeholder="e.g. 1001" />
                      </div>
                      <div className="mf-field">
                        <label className="mf-label">Date of Baptism <span className="required">*</span></label>
                        <input className="mf-input" type="date" max={new Date().toISOString().split('T')[0]} value={form.dateOfBaptism} onChange={(e) => setForm({ ...form, dateOfBaptism: e.target.value })} />
                      </div>
                      <div className="mf-field">
                        <label className="mf-label">Worship Center <span className="required">*</span></label>
                        <input className="mf-input" value={form.worshipCenter} onChange={(e) => setForm({ ...form, worshipCenter: e.target.value })} placeholder="NKST Headquarters" />
                      </div>
                      <div className="mf-field">
                        <label className="mf-label">Bible Verse <span className="required">*</span></label>
                        <input className="mf-input" value={form.bibleVerse} onChange={(e) => setForm({ ...form, bibleVerse: e.target.value })} placeholder="Matthew 28:19" />
                      </div>
                      <div className="mf-field">
                        <label className="mf-label">Baptized By <span className="required">*</span></label>
                        <input className="mf-input" value={form.baptisedBy} onChange={(e) => setForm({ ...form, baptisedBy: e.target.value })} placeholder="Rev. John Doe" />
                      </div>
                      <div className="mf-field">
                        <label className="mf-label">Address</label>
                        <input className="mf-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Baptism location" />
                      </div>
                      <div className="mf-field full">
                        <label className="mf-label">Remark</label>
                        <textarea className="mf-input" rows={2} value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} placeholder="Additional notes…" style={{ resize: 'vertical' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mf-footer">
                <button type="button" className="mf-btn mf-btn-cancel" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="mf-btn mf-btn-save" disabled={createMut.isPending || updateMut.isPending}>
                  {(createMut.isPending || updateMut.isPending) && <span className="mf-spinner"></span>}
                  {createMut.isPending || updateMut.isPending ? 'Saving…' : (editing ? 'Update Member' : 'Save Member')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
