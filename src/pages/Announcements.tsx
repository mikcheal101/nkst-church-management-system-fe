import { useState, useEffect, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { announcementApi } from '../services/api'
import DataTable from '../shared/components/DataTable'
import ConfirmDialog from '../shared/components/ConfirmDialog'

interface Announcement {
  id: string
  title: string
  content: string
  isPublic: boolean
  createdBy: string
  createdAt: string
  status: string
}

interface Event {
  id: string
  title: string
  description: string
  eventStartDate: string
  eventEndDate?: string
  eventType: string
  location?: string
  status: string
  createdAt: string
}

export default function Announcements() {
  const { t } = useTranslation()
  const [tab, setTab] = useState<'announcements' | 'events'>('announcements')
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Announcement | Event | null>(null)
  const [form, setForm] = useState({ title: '', content: '', description: '', eventStartDate: '', eventEndDate: '', eventType: 'WORSHIP', location: '', isPublic: false })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Announcement | Event | null>(null)

  async function load() {
    setLoading(true)
    const [aRes, eRes] = await Promise.all([announcementApi.list(), announcementApi.listEvents()])
    if (aRes.data) setAnnouncements(aRes.data as Announcement[])
    if (eRes.data) setEvents(eRes.data as Event[])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function openCreate() {
    setEditing(null)
    setForm({ title: '', content: '', description: '', eventStartDate: '', eventEndDate: '', eventType: 'WORSHIP', location: '', isPublic: false })
    setShowForm(true)
    setError('')
  }

  function openEdit(item: Announcement | Event) {
    setEditing(item)
    if ('isPublic' in item) {
      const a = item as Announcement
      setForm({ title: a.title, content: a.content, description: '', eventStartDate: '', eventEndDate: '', eventType: 'WORSHIP', location: '', isPublic: a.isPublic })
    } else {
      const e = item as Event
      setForm({ title: e.title, content: '', description: e.description, eventStartDate: e.eventStartDate, eventEndDate: e.eventEndDate || '', eventType: e.eventType, location: e.location || '', isPublic: false })
    }
    setShowForm(true)
    setError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) { setError(t('validation.requiredFields')); return }
    setSaving(true); setError('')

    if (tab === 'announcements') {
      if (editing) {
        const res = await announcementApi.update((editing as Announcement).id, { title: form.title, content: form.content, isPublic: form.isPublic })
        if (res.error) setError(res.error); else setSuccess('Announcement updated')
      } else {
        const res = await announcementApi.create({ title: form.title, content: form.content, isPublic: form.isPublic })
        if (res.error) setError(res.error); else setSuccess('Announcement created')
      }
    } else {
      if (editing) {
        const res = await announcementApi.update((editing as Event).id, { title: form.title, description: form.description, eventStartDate: form.eventStartDate, eventEndDate: form.eventEndDate || null, eventType: form.eventType, location: form.location || null })
        if (res.error) setError(res.error); else setSuccess('Event updated')
      } else {
        const res = await announcementApi.createEvent({ title: form.title, description: form.description, eventStartDate: form.eventStartDate, eventEndDate: form.eventEndDate || null, eventType: form.eventType, location: form.location || null })
        if (res.error) setError(res.error); else setSuccess('Event created')
      }
    }

    setSaving(false); setShowForm(false); load()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteTarget(null); load()
  }

  const announcementCols = [
    { key: 'title', header: 'Title' },
    { key: 'content', header: 'Content', render: (a: Announcement) => a.content.length > 80 ? a.content.slice(0, 80) + '...' : a.content },
    { key: 'status', header: 'Status', render: (a: Announcement) => <span className={`badge badge-${a.status === 'PUBLISHED' ? 'success' : 'secondary'}`}>{a.status}</span> },
    { key: 'createdAt', header: 'Date', render: (a: Announcement) => new Date(a.createdAt).toLocaleDateString() },
    { key: 'actions', header: t('common.actions'), render: (a: Announcement) => (
      <div className="table-actions">
        <button className="btn btn-sm btn-outline" onClick={() => openEdit(a)}>{t('common.edit')}</button>
        <button className="btn btn-sm btn-outline" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(a)}>{t('common.delete')}</button>
      </div>
    )},
  ]

  const eventCols = [
    { key: 'title', header: 'Title' },
    { key: 'eventType', header: 'Type', render: (e: Event) => <span className="badge badge-secondary">{e.eventType}</span> },
    { key: 'eventStartDate', header: 'Start', render: (e: Event) => new Date(e.eventStartDate).toLocaleDateString() },
    { key: 'location', header: 'Location' },
    { key: 'status', header: t('common.status'), render: (e: Event) => <span className={`badge badge-${e.status === 'PUBLISHED' ? 'success' : 'secondary'}`}>{e.status}</span> },
    { key: 'actions', header: t('common.actions'), render: (e: Event) => (
      <div className="table-actions">
        <button className="btn btn-sm btn-outline" onClick={() => openEdit(e)}>{t('common.edit')}</button>
        <button className="btn btn-sm btn-outline" style={{ color: 'var(--color-error)' }} onClick={() => setDeleteTarget(e)}>{t('common.delete')}</button>
      </div>
    )},
  ]

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Announcements & Events</h2>
          <p className="page-subtitle">Manage church announcements and events</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>New {tab === 'announcements' ? 'Announcement' : 'Event'}</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button className={`tab${tab === 'announcements' ? ' active' : ''}`} onClick={() => setTab('announcements')}>📢 Announcements</button>
        <button className={`tab${tab === 'events' ? ' active' : ''}`} onClick={() => setTab('events')}>📅 Events</button>
      </div>

      {tab === 'announcements' ? (
        <DataTable columns={announcementCols as any} data={announcements as any} loading={loading} />
      ) : (
        <DataTable columns={eventCols as any} data={events as any} loading={loading} />
      )}

      {showForm && (
        <div className="dialog-overlay" onClick={() => setShowForm(false)}>
          <div className="dialog dialog-lg" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? 'Edit' : 'New'} {tab === 'announcements' ? 'Announcement' : 'Event'}</h3>
            <form onSubmit={handleSubmit} className="dialog-form">
              <div className="form-group">
                <label>Title <span className="required">*</span></label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              {tab === 'announcements' ? (
                <>
                  <div className="form-group">
                    <label>Content <span className="required">*</span></label>
                    <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={4} />
                  </div>
                  <div className="form-group">
                    <label>
                      <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />
                      {' '}Public (visible to all churches)
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Start Date <span className="required">*</span></label>
                      <input type="datetime-local" value={form.eventStartDate} onChange={(e) => setForm({ ...form, eventStartDate: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>End Date</label>
                      <input type="datetime-local" value={form.eventEndDate} onChange={(e) => setForm({ ...form, eventEndDate: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Type</label>
                      <select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })}>
                        <option value="WORSHIP">Worship</option>
                        <option value="MEETING">Meeting</option>
                        <option value="SOCIAL">Social</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Location</label>
                      <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                    </div>
                  </div>
                </>
              )}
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
        title="Delete?"
        message="This cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        danger
      />
    </div>
  )
}