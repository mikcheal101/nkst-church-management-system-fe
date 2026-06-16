// Members list page. Fetches church members from `/api/v1/members`, supporting search, role/status filter, and CRUD.

import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { usePeopleList, useCreatePerson, useUpdatePerson, useDeletePerson } from '../hooks/usePeople'
import ConfirmDialog from '../shared/components/ConfirmDialog'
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

type MemberTab = 'communicant' | 'non-communicant'

interface FormData {
  firstName: string; lastName: string; email: string; phoneNumber: string
  gender: string; address: string; isBaptized: boolean; isCommunicant: boolean
}
const emptyForm: FormData = {
  firstName: '', lastName: '', email: '', phoneNumber: '',
  gender: 'male', address: '', isBaptized: false, isCommunicant: false,
}
const PAGE_SIZE = 10

export default function Members() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: all = [], isLoading } = usePeopleList()
  const createMut = useCreatePerson()
  const updateMut = useUpdatePerson()
  const deleteMut = useDeletePerson()

  const [tab, setTab] = useState<MemberTab>('communicant')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null)

  const tabbed = all.filter((m) =>
    tab === 'communicant' ? m.isCommunicant : !m.isCommunicant,
  )
  const filtered = query.trim()
    ? tabbed.filter((p) =>
        `${p.firstName} ${p.lastName} ${p.email ?? ''} ${p.phoneNumber ?? ''}`.toLowerCase().includes(query.toLowerCase()),
      )
    : tabbed
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  function openCreate() { setEditing(null); setForm(emptyForm); setShowForm(true) }
  function openEdit(p: Person) {
    setEditing(p)
    setForm({
      firstName: p.firstName, lastName: p.lastName, email: p.email || '', phoneNumber: p.phoneNumber || '',
      gender: p.gender, address: p.address, isBaptized: p.isBaptized, isCommunicant: p.isCommunicant,
    })
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim()) { toast.error('Name is required'); return }
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, data: form })
        toast.success(t('members.updateSuccess'))
      } else {
        await createMut.mutateAsync(form)
        toast.success(t('members.createSuccess'))
      }
      setShowForm(false)
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Operation failed') }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try { await deleteMut.mutateAsync(deleteTarget.id); toast.success(t('members.deleteSuccess')); setDeleteTarget(null) }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Delete failed') }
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

      <div className="member-tabs">
        <button className={`member-tab${tab === 'communicant' ? ' active' : ''}`} onClick={() => { setTab('communicant'); setPage(0) }}>
          Communicant
          <span className="member-tab-count">{all.filter((m) => m.isCommunicant).length}</span>
        </button>
        <button className={`member-tab${tab === 'non-communicant' ? ' active' : ''}`} onClick={() => { setTab('non-communicant'); setPage(0) }}>
          Non-Communicant
          <span className="member-tab-count">{all.filter((m) => !m.isCommunicant).length}</span>
        </button>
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
                  <span className="crud-avatar-sm">{p.firstName.charAt(0)}{p.lastName.charAt(0)}</span>
                  {p.firstName} {p.lastName}
                </td>
                <td>{p.email || '—'}</td>
                <td>{p.phoneNumber || '—'}</td>
                <td><span className="crud-gender">{p.gender}</span></td>
                <td>
                  <span className={`status-badge ${p.isBaptized ? 'status-active' : 'status-inactive'}`}>
                    {p.isBaptized ? 'Baptized' : 'Unbaptized'}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button className="table-action-btn" onClick={() => navigate(`/members/${p.id}`)} title="View"><IconEye /></button>
                    <button className="table-action-btn" onClick={() => openEdit(p)} title="Edit"><IconEdit /></button>
                    <button className="table-action-btn" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(p)} title="Delete"><IconTrash /></button>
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
        <span className="pagination-info">{filtered.length} record{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {showForm && (
        <div className="dialog-overlay" onClick={() => setShowForm(false)}>
          <div className="dialog dialog-lg" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? t('members.editMember') : t('members.addMember')}</h3>
            <form onSubmit={handleSubmit} className="dialog-form">
              <div className="form-row">
                <div className="form-group"><label>{t('members.firstName')} <span className="required">*</span></label><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
                <div className="form-group"><label>{t('members.lastName')} <span className="required">*</span></label><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>{t('members.email')}</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label>{t('members.phone')}</label><input type="tel" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>{t('members.gender')}</label><select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="male">{t('members.male')}</option><option value="female">{t('members.female')}</option></select></div>
                <div className="form-group"><label>{t('settings.churchAddress')}</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" checked={form.isBaptized} onChange={(e) => setForm({ ...form, isBaptized: e.target.checked })} /> Baptized</label></div>
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" checked={form.isCommunicant} onChange={(e) => setForm({ ...form, isCommunicant: e.target.checked })} /> Communicant</label></div>
              </div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>{t('common.cancel')}</button>
                <button type="submit" className="btn btn-primary" disabled={createMut.isPending || updateMut.isPending}>
                  {createMut.isPending || updateMut.isPending ? '…' : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={!!deleteTarget} title={t('members.confirmDelete')} message={t('members.deleteWarning')} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} danger />
    </div>
  )
}
