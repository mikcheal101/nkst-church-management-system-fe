import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useChurches, useCreateChurch, useUpdateChurch, useDeleteChurch, useAllChurches } from '../hooks/useChurches'
import { showSuccessToast, showErrorToast } from '../shared/utils/swal'
import { SearchableSelect } from '../shared/components'
import type { Church, ChurchRequest } from '../services/api'

const IconPlus = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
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
  name: string
  address: string
  parentChurchId: number | null
}

const emptyForm: FormData = { name: '', address: '', parentChurchId: null }

export default function Churches() {
  const { t } = useTranslation()
  const navigate = useNavigate()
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
      showErrorToast(t('validation.requiredFields'))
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
        showSuccessToast(t('common.success'))
      } else {
        await createMut.mutateAsync(payload)
        showSuccessToast(t('churches.createSuccess'))
      }
      setShowForm(false)
    } catch (err) {
      showErrorToast(err instanceof Error ? err.message : 'Operation failed')
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try {
      await deleteMut.mutateAsync(deleteTarget.id)
      showSuccessToast(t('common.success'))
      setDeleteTarget(null)
    } catch (err) {
      showErrorToast(err instanceof Error ? err.message : 'Delete failed')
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
        <button className="btn btn-create" onClick={openCreate}>
          <IconPlus /> {t('churches.createChurch')}
        </button>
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
                      <button className="table-action-btn" onClick={() => navigate(`/churches/${church.id}`)} title={t('common.view')}>
                        <IconEye />
                      </button>
                      <button className="table-action-btn" onClick={() => openEdit(church)} title={t('common.edit')}>
                        <IconEdit />
                      </button>
                      <button className="table-action-btn" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(church)} title={t('common.delete')}>
                        <IconTrash />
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
                  onChange={(id) => setForm((prev) => ({ ...prev, parentChurchId: id }))}
                  placeholder="Search parent church..."
                  excludeIds={editTarget ? new Set([editTarget.id]) : undefined}
                />
              </div>
              <div className="form-group">
                <label>{t('churches.name')} <span className="required">*</span></label>
                <input value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>{t('churches.address')} <span className="required">*</span></label>
                <textarea value={form.address} onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))} rows={2} />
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

    </div>
  )
}
