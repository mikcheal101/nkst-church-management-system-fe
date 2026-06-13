import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { usePeopleList, useCreatePerson, useUpdatePerson, useDeletePerson } from '../hooks/usePeople'
import DataTable from '../shared/components/DataTable'
import ConfirmDialog from '../shared/components/ConfirmDialog'
import type { Person } from '../services/api'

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
  const { data: members = [], isLoading } = usePeopleList()
  const createMut = useCreatePerson()
  const updateMut = useUpdatePerson()
  const deleteMut = useDeletePerson()

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function openEdit(m: Person) {
    setEditing(m)
    setForm({ firstName: m.firstName, lastName: m.lastName, email: m.email || '', phoneNumber: m.phoneNumber || '', gender: m.gender, address: m.address })
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error(t('validation.requiredFields'))
      return
    }
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, data: form })
        toast.success(t('members.updateSuccess'))
      } else {
        await createMut.mutateAsync(form)
        toast.success(t('members.createSuccess'))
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
      toast.success(t('members.deleteSuccess'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null)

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

      <DataTable columns={columns as any} data={members as any} loading={isLoading} />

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
                <button type="submit" className="btn btn-primary" disabled={createMut.isPending || updateMut.isPending}>
                  {createMut.isPending || updateMut.isPending ? t('common.loading') : t('common.save')}
                </button>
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
