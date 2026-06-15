import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { usePastorsList, useCreatePastor, useUpdatePastor, useDeletePastor } from '../hooks/usePeople'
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

const PASTOR_ROLES = ['Senior Pastor', 'Associate Pastor', 'Youth Pastor', 'Worship Pastor', 'Children Pastor', 'Executive Pastor']

interface FormData { firstName: string; lastName: string; email: string; phoneNumber: string; gender: string; address: string; position: string }
const emptyForm: FormData = { firstName: '', lastName: '', email: '', phoneNumber: '', gender: 'male', address: '', position: '' }
const PAGE_SIZE = 10

export default function Pastors() {
  const navigate = useNavigate()
  const { data: pastors = [], isLoading } = usePastorsList()
  const createMut = useCreatePastor()
  const updateMut = useUpdatePastor()
  const deleteMut = useDeletePastor()

  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null)

  const filtered = query.trim()
    ? pastors.filter((p) =>
        `${p.firstName} ${p.lastName} ${p.email ?? ''} ${p.phoneNumber ?? ''} ${p.position ?? ''}`.toLowerCase().includes(query.toLowerCase()),
      )
    : pastors
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  function openCreate() { setEditing(null); setForm(emptyForm); setShowForm(true) }
  function openEdit(p: Person) {
    setEditing(p)
    setForm({ firstName: p.firstName, lastName: p.lastName, email: p.email || '', phoneNumber: p.phoneNumber || '', gender: p.gender, address: p.address, position: p.position || '' })
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim()) { toast.error('Name is required'); return }
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, data: form })
        toast.success('Pastor updated')
      } else {
        await createMut.mutateAsync(form)
        toast.success('Pastor created')
      }
      setShowForm(false)
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Operation failed') }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try { await deleteMut.mutateAsync(deleteTarget.id); toast.success('Pastor deleted'); setDeleteTarget(null) }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Delete failed') }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Pastors</h2>
          <p className="page-subtitle">Manage church pastors</p>
        </div>
        <button className="btn btn-create" onClick={openCreate}><IconPlus /> Add Pastor</button>
      </div>

      <div className="crud-table-toolbar">
        <div className="crud-search">
          <IconSearch />
          <input type="text" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0) }} placeholder="Search pastors…" />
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
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={7} className="crud-empty">Loading…</td></tr>}
            {!isLoading && paged.length === 0 && <tr><td colSpan={7} className="crud-empty">No pastors found</td></tr>}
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
                <td><span className="crud-role">{p.position || '—'}</span></td>
                <td>
                  <div className="table-actions">
                    <button className="table-action-btn" onClick={() => navigate(`/pastors/${p.id}`)} title="View"><IconEye /></button>
                    <button className="table-action-btn" onClick={() => openEdit(p)} title="Edit"><IconEdit /></button>
                    <button className="table-action-btn" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(p)} title="Delete"><IconTrash /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="crud-pagination">
        <span className="crud-count">{filtered.length} total</span>
        <div className="st-pagination">
          <button className="st-page-btn" disabled={totalPages <= 1 || safePage === 0} onClick={() => setPage(safePage - 1)}>‹</button>
          {Array.from({ length: totalPages }, (_, i) => i)
            .filter((i) => totalPages <= 1 || i === 0 || i === totalPages - 1 || Math.abs(i - safePage) <= 1)
            .map((i, idx, arr) => (
              <span key={i} style={{ display: 'contents' }}>
                {totalPages > 1 && idx > 0 && arr[idx - 1] !== i - 1 && <span className="st-page-ellipsis">…</span>}
                <button className={`st-page-btn${i === safePage ? ' st-page-btn--active' : ''}`} disabled={totalPages <= 1} onClick={() => setPage(i)}>{i + 1}</button>
              </span>
            ))}
          <button className="st-page-btn" disabled={totalPages <= 1 || safePage >= totalPages - 1} onClick={() => setPage(safePage + 1)}>›</button>
        </div>
      </div>

      {showForm && (
        <div className="dialog-overlay" onClick={() => setShowForm(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? 'Edit Pastor' : 'Add Pastor'}</h3>
            <form onSubmit={handleSubmit} className="dialog-form">
              <div className="form-row">
                <div className="form-group"><label>First Name <span className="required">*</span></label><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
                <div className="form-group"><label>Last Name <span className="required">*</span></label><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label>Phone</label><input type="tel" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Gender</label><select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="male">Male</option><option value="female">Female</option></select></div>
              <div className="form-group"><label>Pastor Role</label><select value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}><option value="">Select role…</option>{PASTOR_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createMut.isPending || updateMut.isPending}>
                  {createMut.isPending || updateMut.isPending ? '…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={!!deleteTarget} title="Delete pastor?" message="This action cannot be undone." onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} danger />
    </div>
  )
}
