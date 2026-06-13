import { useState, useEffect, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { churchApi, type Church } from '../services/api'
import { SearchableSelect } from '../shared/components'

interface FormData {
  name: string
  address: string
  parentChurchId: number | null
}

const emptyForm: FormData = { name: '', address: '', parentChurchId: null }

export default function Churches() {
  const { t } = useTranslation()
  const [churches, setChurches] = useState<Church[]>([])
  const [allChurches, setAllChurches] = useState<Church[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState<Church | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Church | null>(null)
  const pageSize = 10

  async function load(p = page) {
    setLoading(true)
    const res = await churchApi.list(p, pageSize)
    if (res.data) {
      setChurches(res.data.content)
      setTotalPages(res.data.totalPages)
      setTotalElements(res.data.totalElements)
      setPage(res.data.number)
    }
    setLoading(false)
  }

  async function loadAllChurches() {
    const res = await churchApi.list(0, 200)
    if (res.data) {
      setAllChurches(res.data.content)
    }
  }

  useEffect(() => { load(0); loadAllChurches() }, [])

  function goToPage(p: number) {
    setPage(p)
    load(p)
  }

  function openCreate() {
    setEditTarget(null)
    setForm(emptyForm)
    loadAllChurches()
    setShowForm(true)
  }

  function openEdit(church: Church) {
    setEditTarget(church)
    setForm({
      name: church.name,
      address: church.address,
      parentChurchId: church.parentChurchId ?? null,
    })
    loadAllChurches()
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim() || !form.address.trim()) {
      toast.error(t('validation.requiredFields'))
      return
    }
    setSaving(true)

    const data = {
      name: form.name.trim(),
      address: form.address.trim(),
      parentChurchId: form.parentChurchId,
    }

    if (editTarget) {
      const res = await churchApi.update(editTarget.id, data)
      setSaving(false)
      if (res.error) {
        toast.error(res.error)
        return
      }
      toast.success(t('common.success'))
    } else {
      const res = await churchApi.create(data)
      setSaving(false)
      if (res.error) {
        toast.error(res.error)
        return
      }
      toast.success(t('churches.createSuccess'))
    }

    setShowForm(false)
    load()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    const res = await churchApi.delete(deleteTarget.id)
    if (res.error) toast.error(res.error)
    else toast.success(t('common.success'))
    setDeleteTarget(null)
    load()
  }

  function parentName(church: Church): string {
    if (!church.parentChurchId) return '—'
    const parent = allChurches.find((c) => c.id === church.parentChurchId)
    return parent?.name || `#${church.parentChurchId}`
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

      {!loading && (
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
                  <td className="cell-actions">
                    <button className="btn btn-sm btn-outline" onClick={() => openEdit(church)}>
                      {t('common.edit')}
                    </button>
                    <button className="btn btn-sm btn-outline" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(church)}>
                      {t('common.delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-sm btn-outline" disabled={page === 0} onClick={() => goToPage(page - 1)}>
                ← Previous
              </button>
              <span className="pagination-info">
                Page {page + 1} of {totalPages}
              </span>
              <button className="btn btn-sm btn-outline" disabled={page >= totalPages - 1} onClick={() => goToPage(page + 1)}>
                Next →
              </button>
            </div>
          )}
          <p className="text-muted">Total: {totalElements} records</p>
        </div>
      )}

      {loading && <div className="text-center py-2">{t('common.loading')}</div>}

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
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? t('common.loading') : t('common.save')}</button>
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
