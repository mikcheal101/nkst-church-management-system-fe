import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { useChurches, useCreateChurch, useUpdateChurch, useDeleteChurch, useAllChurches } from '../hooks/useChurches'
import { SearchableSelect } from '../shared/components'
import type { Church, ChurchRequest } from '../services/api'

interface FormData {
  name: string
  address: string
  parentChurchId: number | null
}

const emptyForm: FormData = { name: '', address: '', parentChurchId: null }

export default function Churches() {
  const { t } = useTranslation()
  const [page, setPage] = useState(0)
  const pageSize = 10
  const { data, isLoading } = useChurches(page, pageSize)
  const { data: allData } = useAllChurches()
  const createMut = useCreateChurch()
  const updateMut = useUpdateChurch()
  const deleteMut = useDeleteChurch()

  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState<Church | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Church | null>(null)
  const [viewTarget, setViewTarget] = useState<Church | null>(null)

  const churches = data?.content ?? []
  const totalElements = data?.totalElements ?? 0
  const totalPages = data?.totalPages ?? 0
  const allChurches = allData?.content ?? []

  function openCreate() {
    setEditTarget(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function openEdit(church: Church) {
    setEditTarget(church)
    setForm({
      name: church.name,
      address: church.address,
      parentChurchId: church.parentChurch?.id ?? church.parentChurchId ?? null,
    })
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim() || !form.address.trim()) {
      toast.error(t('validation.requiredFields'))
      return
    }
    const payload: ChurchRequest = {
      name: form.name.trim(),
      address: form.address.trim(),
      parentChurchId: form.parentChurchId,
    }
    try {
      if (editTarget) {
        await updateMut.mutateAsync({ id: editTarget.id, data: payload })
        toast.success(t('common.success'))
      } else {
        await createMut.mutateAsync(payload)
        toast.success(t('churches.createSuccess'))
      }
      setShowForm(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Operation failed')
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try {
      await deleteMut.mutateAsync(deleteTarget.id)
      toast.success(t('common.success'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  function parentName(church: Church): string {
    if (church.parentChurch) return church.parentChurch.name
    if (church.parentChurchId) {
      const parent = allChurches.find((c) => c.id === church.parentChurchId)
      if (parent) return parent.name
      return `#${church.parentChurchId}`
    }
    return '—'
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">{t('churches.title')}</h2>
          <p className="page-subtitle">{t('churches.description')}</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>{t('churches.createChurch')}</button>
      </div>

      {!isLoading && (
        <div className="church-list-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('churches.name')}</th>
                <th>{t('churches.address')}</th>
                <th>{t('churches.parentChurch')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {churches.length === 0 && (
                <tr><td colSpan={5} className="text-center">{t('common.noData')}</td></tr>
              )}
              {churches.map((church, i) => (
                <tr key={church.id}>
                  <td>{page * pageSize + i + 1}</td>
                  <td>{church.name}</td>
                  <td>{church.address}</td>
                  <td>{parentName(church)}</td>
                  <td>
                    <div className="table-actions">
                      <button className="btn btn-sm btn-outline" onClick={() => setViewTarget(church)} title={t('common.view')}>
                        👁️
                      </button>
                      <button className="btn btn-sm btn-outline" onClick={() => openEdit(church)} title={t('common.edit')}>
                        ✏️
                      </button>
                      <button className="btn btn-sm btn-outline" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(church)} title={t('common.delete')}>
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pagination">
            <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || page === 0} onClick={() => setPage(0)} title="First page">
              «
            </button>
            <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || page === 0} onClick={() => setPage(page - 1)}>
              ‹
            </button>
            {Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i)
              .filter((i) => totalPages <= 1 || i === 0 || i === totalPages - 1 || Math.abs(i - page) <= 1)
              .map((i, idx, arr) => (
                <span key={i} style={{ display: 'contents' }}>
                  {totalPages > 1 && idx > 0 && arr[idx - 1] !== i - 1 && <span className="pagination-ellipsis">…</span>}
                  <button
                    className={`btn btn-sm ${i === page ? 'btn-primary' : 'btn-outline'}`}
                    disabled={totalPages <= 1}
                    onClick={() => setPage(i)}
                  >
                    {i + 1}
                  </button>
                </span>
              ))}
            <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || page >= totalPages - 1} onClick={() => setPage(page + 1)}>
              ›
            </button>
            <button className="btn btn-sm btn-outline" disabled={totalPages <= 1 || page >= totalPages - 1} onClick={() => setPage(totalPages - 1)} title="Last page">
              »
            </button>
            <span className="pagination-info">{totalElements} record{totalElements !== 1 ? 's' : ''}</span>
          </div>
        </div>
      )}

      {isLoading && <div className="text-center py-2">{t('common.loading')}</div>}

      {showForm && (
        <div className="dialog-overlay" onClick={() => { setShowForm(false); setEditTarget(null) }}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>{editTarget ? t('common.edit') : t('churches.createChurch')}</h3>
            <form onSubmit={handleSubmit} className="dialog-form">
              <div className="form-group">
                <label>{t('churches.parentChurch')}</label>
                <SearchableSelect
                  options={allChurches.map((c) => ({ id: c.id, label: c.name }))}
                  value={form.parentChurchId}
                  onChange={(id) => setForm({ ...form, parentChurchId: id })}
                  placeholder="Search parent church..."
                  excludeIds={editTarget ? new Set([editTarget.id]) : undefined}
                />
              </div>
              <div className="form-group">
                <label>{t('churches.name')} <span className="required">*</span></label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>{t('churches.address')} <span className="required">*</span></label>
                <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} />
              </div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => { setShowForm(false); setEditTarget(null) }}>{t('common.cancel')}</button>
                <button type="submit" className="btn btn-primary" disabled={updateMut.isPending || createMut.isPending}>
                  {updateMut.isPending || createMut.isPending ? t('common.loading') : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="dialog-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>{t('churches.confirmDelete')}</h3>
            <p>{t('churches.deleteWarning')}</p>
            <div className="dialog-actions">
              <button className="btn btn-outline" onClick={() => setDeleteTarget(null)}>{t('common.cancel')}</button>
              <button className="btn btn-primary" style={{ background: 'var(--color-error)', borderColor: 'var(--color-error)' }} onClick={handleDelete}>{t('common.confirm')}</button>
            </div>
          </div>
        </div>
      )}

      {viewTarget && (
        <div className="dialog-overlay" onClick={() => setViewTarget(null)}>
          <div className="dialog dialog-lg church-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="church-detail-header">
              <span className="church-detail-badge">#{viewTarget.id}</span>
              <h3>{viewTarget.name}</h3>
              <button className="btn btn-sm btn-ghost close-btn" onClick={() => setViewTarget(null)}>✕</button>
            </div>

            <div className="church-detail-body">
              <div className="detail-section">
                <h4 className="detail-section-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  Location
                </h4>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="detail-label">{t('churches.address')}</span>
                    <span className="detail-value">{viewTarget.address}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h4 className="detail-section-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  Parent Church
                </h4>
                {viewTarget.parentChurch ? (
                  <div className="detail-card">
                    <div className="detail-card-header">
                      <span className="detail-card-icon">⛪</span>
                      <div>
                        <span className="detail-card-title">{viewTarget.parentChurch.name}</span>
                        <span className="detail-card-subtitle">{viewTarget.parentChurch.address}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <span className="detail-value muted">—</span>
                )}
              </div>

              {viewTarget.pastors && viewTarget.pastors.length > 0 && (
                <div className="detail-section">
                  <h4 className="detail-section-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    Pastors
                  </h4>
                  <div className="pastor-list">
                    {viewTarget.pastors.map((p: any) => (
                      <div key={p.id ?? p.name} className="pastor-chip">{p.name}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="church-detail-footer">
              <button className="btn btn-outline" onClick={() => setViewTarget(null)}>{t('common.close')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
