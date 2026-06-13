import { useState, useEffect, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { peopleApi, type Person } from '../services/api'
import DataTable from '../shared/components/DataTable'
import ConfirmDialog from '../shared/components/ConfirmDialog'

interface FormData {
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  gender: string
  address: string
}

const emptyForm: FormData = { firstName: '', lastName: '', email: '', phoneNumber: '', gender: 'male', address: '' }

export default function Members() {
  const { t } = useTranslation()
  const [members, setMembers] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null)

  async function load() {
    setLoading(true)
    const res = await peopleApi.list()
    if (res.data) setMembers(res.data as Person[])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
    setError('')
  }

  function openEdit(m: Person) {
    setEditing(m)
    setForm({ firstName: m.firstName, lastName: m.lastName, email: m.email || '', phoneNumber: m.phoneNumber || '', gender: m.gender, address: m.address })
    setShowForm(true)
    setError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError(t('validation.requiredFields'))
      return
    }
    setSaving(true)
    setError('')
    if (editing) {
      const res = await peopleApi.update(editing.id, form)
      if (res.error) setError(res.error)
      else setSuccess(t('members.updateSuccess'))
    } else {
      const res = await peopleApi.create(form)
      if (res.error) setError(res.error)
      else setSuccess(t('members.createSuccess'))
    }
    setSaving(false)
    setShowForm(false)
    load()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    const res = await peopleApi.delete(deleteTarget.id)
    if (res.error) setError(res.error)
    else setSuccess(t('members.deleteSuccess'))
    setDeleteTarget(null)
    load()
  }

  const columns = [
    { key: 'firstName', header: t('members.firstName'), render: (m: Person) => `${m.firstName} ${m.lastName}` },
    { key: 'email', header: t('members.email') },
    { key: 'phoneNumber', header: t('members.phone') },
    { key: 'gender', header: t('members.gender') },
    {
      key: 'actions', header: t('common.actions'),
      render: (m: Person) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-outline" onClick={() => openEdit(m)}>{t('common.edit')}</button>
          <button className="btn btn-sm btn-outline" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(m)}>{t('common.delete')}</button>
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">{t('members.title')}</h2>
          <p className="page-subtitle">{t('members.description')}</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>{t('members.addMember')}</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <DataTable columns={columns as any} data={members as any} loading={loading} />

      {showForm && (
        <div className="dialog-overlay" onClick={() => setShowForm(false)}>
          <div className="dialog dialog-lg" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? t('members.editMember') : t('members.addMember')}</h3>
            <form onSubmit={handleSubmit} className="dialog-form">
              <div className="form-row">
                <div className="form-group">
                  <label>{t('members.firstName')} <span className="required">*</span></label>
                  <input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>{t('members.lastName')} <span className="required">*</span></label>
                  <input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>{t('members.email')}</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>{t('members.phone')}</label>
                  <input type="tel" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>{t('members.gender')}</label>
                  <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="male">{t('members.male')}</option>
                    <option value="female">{t('members.female')}</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>{t('settings.churchAddress')}</label>
                  <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
              </div>
              <div className="dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>{t('common.cancel')}</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? t('common.loading') : t('common.save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={t('members.confirmDelete')}
        message={t('members.deleteWarning')}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        danger
      />
    </div>
  )
}
