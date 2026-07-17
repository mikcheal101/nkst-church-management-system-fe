import { useState, useMemo, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { usePeopleList, useCreatePerson, useUpdatePerson, useDeletePerson } from '../hooks/usePeople'
import { useAllChurches } from '../hooks/useChurches'
import ConfirmDialog from '../shared/components/ConfirmDialog'
import type { Person } from '../services/api'

const IconPlus = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
)
const IconSearch = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
)
const IconX = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
)
const IconEye = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
)
const IconEdit = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
)
const IconTrash = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
)
const IconUser = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
)
const IconClose = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
)
const IconEmail = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
)
const IconPhone = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
)
const IconMapPin = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
)
const IconChevronDown = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
)
const IconArrowUpDown = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>
)
const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
)
const IconCross = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M2 12h20" strokeWidth="3"/></svg>
)
const IconChurch = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
)

const PAGE_SIZE = 12

interface FormData {
  firstName: string; lastName: string; middleName: string; emailAddress: string; tel: string
  gender: string; address: string; isBaptised: boolean; churchId: string
  serialNumber: string; dateOfBaptism: string; worshipCenter: string
  bibleVerse: string; baptisedBy: string; remark: string
}
const emptyForm: FormData = {
  firstName: '', lastName: '', middleName: '', emailAddress: '', tel: '',
  gender: 'Female', address: '', isBaptised: false, churchId: '',
  serialNumber: '', dateOfBaptism: '', worshipCenter: '',
  bibleVerse: '', baptisedBy: '', remark: '',
}

function getBaptised(p: Person) {
  return p.baptised ?? p.isBaptised ?? p.isBaptized ?? p.isCommunicant ?? false
}

const GENDERS = ['', 'Male', 'Female'] as const
const STATUSES = ['', 'Communicant', 'Non-communicant'] as const
const SORTS = [
  { value: '', label: 'Default' },
  { value: 'firstName,asc', label: 'Name A\u2013Z' },
  { value: 'firstName,desc', label: 'Name Z\u2013A' },
  { value: 'dateOfBirth,asc', label: 'Age \u2191' },
  { value: 'dateOfBirth,desc', label: 'Age \u2193' },
]

function SelectFilter({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void
  options: readonly string[] | { value: string; label: string }[]
  placeholder?: string
}) {
  const items = Array.isArray(options) && typeof options[0] === 'string'
    ? (options as readonly string[]).map((o) => ({ value: o, label: o || placeholder || 'All' }))
    : (options as { value: string; label: string }[])
  return (
    <div style={{ position: 'relative' }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          padding: '0.375rem 1.75rem 0.375rem 0.625rem',
          fontSize: '0.75rem', fontWeight: 500,
          border: '1px solid var(--color-border)',
          borderRadius: 6,
          background: 'var(--color-surface)',
          color: value ? 'var(--color-text)' : 'var(--color-text-muted)',
          outline: 'none', cursor: 'pointer',
          fontFamily: 'inherit',
          appearance: 'none',
          minWidth: 110,
          transition: 'border-color 0.15s',
        }}
        onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-primary)'}
        onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
      >
        {items.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <span style={{
        position: 'absolute', right: '0.375rem', top: '50%',
        transform: 'translateY(-50%)',
        color: 'var(--color-text-muted)', pointerEvents: 'none',
        display: 'flex',
      }}>
        <IconChevronDown />
      </span>
    </div>
  )
}

export default function Members() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [position, setPosition] = useState('')
  const [genderFilter, setGenderFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sort, setSort] = useState('')

  const { data: pageResponse, isLoading } = usePeopleList({
    search: query || undefined,
    position: position || undefined,
    sort: sort || undefined,
    page,
    size: PAGE_SIZE,
  })

  const serverData = pageResponse?.content ?? []
  const totalPages = pageResponse?.totalPages ?? 1
  const totalElements = pageResponse?.totalElements ?? 0

  const filtered = useMemo(() => {
    let items = serverData
    if (genderFilter) {
      items = items.filter((p) => p.gender?.toLowerCase() === genderFilter.toLowerCase())
    }
    if (statusFilter) {
      const wantCommunicant = statusFilter === 'Communicant'
      items = items.filter((p) => {
        const b = getBaptised(p)
        return wantCommunicant ? b : !b
      })
    }
    return items
  }, [serverData, genderFilter, statusFilter])

  const { data: churchesData } = useAllChurches()
  const churches = churchesData?.content ?? []

  const createMut = useCreatePerson()
  const updateMut = useUpdatePerson()
  const deleteMut = useDeletePerson()

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null)

  function openCreate() { setEditing(null); setForm(emptyForm); setShowForm(true) }
  function openEdit(p: Person) {
    const rec = p.baptismRecord
    setEditing(p)
    setForm({
      firstName: p.firstName, lastName: p.lastName, middleName: p.middleName || '',
      emailAddress: p.emailAddress || '', tel: p.tel || '',
      gender: p.gender, address: p.address || '',
      isBaptised: getBaptised(p), churchId: p.churchId ? String(p.churchId) : '',
      serialNumber: rec?.serialNumber ? String(rec.serialNumber) : '',
      dateOfBaptism: rec?.dateOfBaptism || '',
      worshipCenter: rec?.worshipCenter || '',
      bibleVerse: rec?.bibleVerse || '',
      baptisedBy: rec?.baptizedBy || '',
      remark: rec?.remark || '',
    })
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim()) { toast.error('Name is required'); return }
    if (!form.tel.trim()) { toast.error('Phone number is required'); return }
    try {
      const payload: Record<string, unknown> = {
        firstName: form.firstName, lastName: form.lastName, middleName: form.middleName || null,
        emailAddress: form.emailAddress, tel: form.tel, gender: form.gender,
        address: form.address, isBaptised: form.isBaptised,
        churchId: form.churchId ? Number(form.churchId) : null,
      }
      if (form.isBaptised) {
        payload.serialNumber = form.serialNumber ? Number(form.serialNumber) : null
        payload.dateOfBaptism = form.dateOfBaptism || null
        payload.worshipCenter = form.worshipCenter || null
        payload.bibleVerse = form.bibleVerse || null
        payload.baptisedBy = form.baptisedBy || null
        payload.remark = form.remark || null
      }
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, data: payload as Partial<Person> })
        toast.success(t('members.updateSuccess'))
      } else {
        await createMut.mutateAsync(payload as Partial<Person>)
        toast.success(t('members.createSuccess'))
      }
      setShowForm(false)
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Operation failed') }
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

  function handleSearch(val: string) {
    setQuery(val)
    setPage(0)
  }

  const safePage = Math.min(page, totalPages - 1)
  const hasServerFilters = !!(query || position)
  const hasClientFilters = !!(genderFilter || statusFilter)
  const hasAnyFilter = hasServerFilters || hasClientFilters

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">{t('members.title')}</h2>
          <p className="page-subtitle">{t('members.description')}</p>
        </div>
        <button className="btn btn-create" onClick={openCreate}><IconPlus /> {t('members.addMember')}</button>
      </div>

      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.625rem',
        marginBottom: '1rem', flexWrap: 'wrap',
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 320 }}>
          <span style={{
            position: 'absolute', left: '0.625rem', top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--color-text-muted)', pointerEvents: 'none',
            display: 'flex',
          }}>
            <IconSearch />
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name, email or phone"
            style={{
              width: '100%', padding: '0.4375rem 2rem 0.4375rem 2rem',
              border: '1px solid var(--color-border)',
              borderRadius: 6,
              background: 'var(--color-surface)',
              color: 'var(--color-text)',
              fontSize: '0.8125rem', outline: 'none',
              fontFamily: 'inherit',
              transition: 'border-color 0.15s',
            }}
            onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-primary)'}
            onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
          />
          {query && (
            <button
              style={{
                position: 'absolute', right: '0.375rem', top: '50%',
                transform: 'translateY(-50%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '1.125rem', height: '1.125rem',
                border: 'none', borderRadius: '50%',
                background: 'var(--color-bg)', color: 'var(--color-text-muted)',
                cursor: 'pointer', padding: 0,
              }}
              onClick={() => handleSearch('')}
            >
              <IconX />
            </button>
          )}
        </div>
        <SelectFilter value={position} onChange={(v) => { setPosition(v); setPage(0) }} options={['', 'Pastor', 'Elder', 'Deacon']} placeholder="Position" />
        <SelectFilter value={genderFilter} onChange={setGenderFilter} options={GENDERS} placeholder="Gender" />
        <SelectFilter value={statusFilter} onChange={setStatusFilter} options={STATUSES} placeholder="Status" />
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.25rem',
          marginLeft: 'auto',
        }}>
          {hasAnyFilter && (
            <button
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                padding: '0.375rem 0.625rem',
                fontSize: '0.75rem', fontWeight: 500,
                border: '1px solid var(--color-border)',
                borderRadius: 6,
                background: 'var(--color-surface)',
                color: 'var(--color-text-secondary)',
                cursor: 'pointer', fontFamily: 'inherit',
                transition: 'background 0.12s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-bg)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
              onClick={() => { setPosition(''); setGenderFilter(''); setStatusFilter(''); setQuery(''); setPage(0) }}
            >
              <IconX /> Clear
            </button>
          )}
          <SelectFilter value={sort} onChange={(v) => { setSort(v); setPage(0) }} options={SORTS} placeholder="Sort" />
          {totalElements > 0 && (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', marginLeft: '0.25rem' }}>
              {filtered.length} of {totalElements}
            </span>
          )}
        </div>
      </div>

      {isLoading && (
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <div style={{
            display: 'inline-block', width: 28, height: 28,
            border: '2px solid var(--color-border)', borderTopColor: 'var(--color-primary)',
            borderRadius: '50%', animation: 'spin 0.6s linear infinite',
          }} />
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
          <div style={{
            width: 48, height: 48, borderRadius: '50%',
            background: 'var(--color-bg)', margin: '0 auto 0.75rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--color-text-muted)',
          }}>
            <IconUser />
          </div>
          {hasAnyFilter ? 'No members match your filters' : 'No members found'}
        </div>
      )}

      {!isLoading && filtered.length > 0 && (
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '0.875rem',
          }}>
            {filtered.map((p) => {
              const baptised = getBaptised(p)
              const initials = `${(p.firstName || '')[0] || ''}${(p.lastName || '')[0] || ''}`.toUpperCase()
              const fullName = [p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ')
              return (
                <div
                  key={p.id}
                  style={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 12,
                    padding: '1rem 1.125rem',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s, transform 0.2s',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--color-primary) 25%, var(--color-border))'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.transform = 'none'
                    e.currentTarget.style.borderColor = 'var(--color-border)'
                  }}
                  onClick={() => navigate(`/members/${p.id}`)}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      width: 44, height: 44, borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--color-primary), #5c0e0e)',
                      color: '#fff', fontSize: '1rem', fontWeight: 700,
                      flexShrink: 0,
                    }}>
                      {initials}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)', marginBottom: '0.25rem' }}>
                        {fullName}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.125rem' }}>
                        {p.emailAddress && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                            <IconEmail /> {p.emailAddress}
                          </span>
                        )}
                        {p.tel && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                            <IconPhone /> {p.tel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    marginTop: '0.75rem', paddingTop: '0.75rem',
                    borderTop: '1px solid var(--color-border)',
                  }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      padding: '0.125rem 0.5rem', borderRadius: 999,
                      fontSize: '0.625rem', fontWeight: 600,
                      background: 'color-mix(in srgb, var(--color-primary) 8%, transparent)',
                      color: 'var(--color-primary)',
                      border: '1px solid color-mix(in srgb, var(--color-primary) 15%, transparent)',
                    }}>
                      {p.gender}
                    </span>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                      padding: '0.125rem 0.5rem', borderRadius: 999,
                      fontSize: '0.625rem', fontWeight: 600,
                      background: baptised
                        ? 'color-mix(in srgb, var(--color-success) 12%, transparent)'
                        : 'color-mix(in srgb, var(--color-text-muted) 10%, transparent)',
                      color: baptised ? 'var(--color-success)' : 'var(--color-text-muted)',
                      border: `1px solid ${baptised
                        ? 'color-mix(in srgb, var(--color-success) 20%, transparent)'
                        : 'color-mix(in srgb, var(--color-text-muted) 15%, transparent)'}`,
                    }}>
                      <span style={{
                        display: 'inline-block', width: 4, height: 4, borderRadius: '50%',
                        background: baptised ? 'var(--color-success)' : 'var(--color-text-muted)',
                      }} />
                      {baptised ? 'Communicant' : 'Non-communicant'}
                    </span>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.125rem' }}>
                      <button
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: 28, height: 28, border: 'none', borderRadius: 6,
                          background: 'transparent', color: 'var(--color-text-muted)',
                          cursor: 'pointer', transition: 'background 0.12s, color 0.12s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-bg)'; e.currentTarget.style.color = 'var(--color-text)' }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text-muted)' }}
                        onClick={(e) => { e.stopPropagation(); navigate(`/members/${p.id}`) }}
                        title="View"
                      >
                        <IconEye />
                      </button>
                      <button
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: 28, height: 28, border: 'none', borderRadius: 6,
                          background: 'transparent', color: 'var(--color-text-muted)',
                          cursor: 'pointer', transition: 'background 0.12s, color 0.12s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-bg)'; e.currentTarget.style.color = 'var(--color-text)' }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text-muted)' }}
                        onClick={(e) => { e.stopPropagation(); openEdit(p) }}
                        title="Edit"
                      >
                        <IconEdit />
                      </button>
                      <button
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: 28, height: 28, border: 'none', borderRadius: 6,
                          background: 'transparent', color: 'var(--color-text-muted)',
                          cursor: 'pointer', transition: 'background 0.12s, color 0.12s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'color-mix(in srgb, var(--color-error) 10%, transparent)'; e.currentTarget.style.color = 'var(--color-error)' }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text-muted)' }}
                        onClick={(e) => { e.stopPropagation(); setDeleteTarget(p) }}
                        title="Delete"
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="pagination pagination-right" style={{ marginTop: '1.25rem' }}>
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
          </div>
        </>
      )}

      {showForm && (
        <div className="mf-overlay" onClick={() => setShowForm(false)}>
          <div className="mf-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="mf-header">
              <div className="mf-header-icon"><IconUser /></div>
              <div className="mf-header-text">
                <h3 className="mf-header-title">{editing ? t('members.editMember') : t('members.addMember')}</h3>
                <p className="mf-header-sub">{editing ? 'Update member information' : 'Add a new member to the church'}</p>
              </div>
              <button className="mf-close" onClick={() => setShowForm(false)}><IconClose /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="mf-body">
                <div className="mf-section">
                  <h4 className="mf-section-title"><IconUser /> Personal Information</h4>
                  <div className="mf-grid">
                    <div className="mf-field">
                      <label className="mf-label">{t('members.firstName')} <span className="required">*</span></label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconUser /></span>
                        <input className="mf-input" style={{ paddingLeft: '2.25rem' }} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
                      </div>
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">{t('members.lastName')} <span className="required">*</span></label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconUser /></span>
                        <input className="mf-input" style={{ paddingLeft: '2.25rem' }} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
                      </div>
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">Middle Name</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconUser /></span>
                        <input className="mf-input" style={{ paddingLeft: '2.25rem' }} value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} />
                      </div>
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">{t('members.gender')}</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconUser /></span>
                        <select className="mf-input" style={{ paddingLeft: '2.25rem' }} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                      </div>
                    </div>
                    <div className="mf-field full">
                      <label className="mf-label">Address</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconMapPin /></span>
                        <input className="mf-input" style={{ paddingLeft: '2.25rem' }} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mf-section">
                  <h4 className="mf-section-title"><IconEmail /> Contact</h4>
                  <div className="mf-grid">
                    <div className="mf-field">
                      <label className="mf-label">{t('members.email')}</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconEmail /></span>
                        <input className="mf-input" style={{ paddingLeft: '2.25rem' }} type="email" value={form.emailAddress} onChange={(e) => setForm({ ...form, emailAddress: e.target.value })} />
                      </div>
                    </div>
                    <div className="mf-field">
                      <label className="mf-label">{t('members.phone')}</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconPhone /></span>
                        <input className="mf-input" style={{ paddingLeft: '2.25rem' }} type="tel" value={form.tel} onChange={(e) => setForm({ ...form, tel: e.target.value })} required />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mf-section">
                  <h4 className="mf-section-title"><IconChurch /> Church</h4>
                  <div className="mf-grid">
                    <div className="mf-field full">
                      <label className="mf-label">Church</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', display: 'flex', pointerEvents: 'none' }}><IconChurch /></span>
                        <select className="mf-input" style={{ paddingLeft: '2.25rem' }} value={form.churchId} onChange={(e) => setForm({ ...form, churchId: e.target.value })}>
                          <option value="">Select a church</option>
                          {churches.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mf-section">
                  <h4 className="mf-section-title"><IconCross /> Baptism</h4>
                  <div className="mf-toggle-wrap">
                    <label className="mf-toggle">
                      <input type="checkbox" checked={form.isBaptised} onChange={(e) => setForm({ ...form, isBaptised: e.target.checked })} />
                      <span className="mf-toggle-slider" />
                    </label>
                    <span className="mf-toggle-label">Baptised</span>
                    <span className="mf-toggle-hint">{form.isBaptised ? 'Communicant Member' : 'Non-Communicant Member'}</span>
                  </div>
                  {form.isBaptised && (
                    <div style={{ marginTop: '1rem' }}>
                      <h4 className="mf-section-title" style={{ fontSize: '0.8125rem' }}>Baptism Details</h4>
                      <div className="mf-grid">
                        <div className="mf-field">
                          <label className="mf-label">Serial Number <span className="required">*</span></label>
                          <input className="mf-input" type="number" value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} />
                        </div>
                        <div className="mf-field">
                          <label className="mf-label">Date of Baptism <span className="required">*</span></label>
                          <input className="mf-input" type="date" value={form.dateOfBaptism} onChange={(e) => setForm({ ...form, dateOfBaptism: e.target.value })} />
                        </div>
                        <div className="mf-field">
                          <label className="mf-label">Worship Center <span className="required">*</span></label>
                          <input className="mf-input" value={form.worshipCenter} onChange={(e) => setForm({ ...form, worshipCenter: e.target.value })} />
                        </div>
                        <div className="mf-field">
                          <label className="mf-label">Bible Verse <span className="required">*</span></label>
                          <input className="mf-input" value={form.bibleVerse} onChange={(e) => setForm({ ...form, bibleVerse: e.target.value })} />
                        </div>
                        <div className="mf-field">
                          <label className="mf-label">Baptised By <span className="required">*</span></label>
                          <input className="mf-input" value={form.baptisedBy} onChange={(e) => setForm({ ...form, baptisedBy: e.target.value })} />
                        </div>
                        <div className="mf-field full">
                          <label className="mf-label">Remark</label>
                          <textarea className="mf-input" rows={2} value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="mf-footer">
                <button type="button" className="mf-btn mf-btn-cancel" onClick={() => setShowForm(false)}><IconX /> {t('common.cancel')}</button>
                <button type="submit" className="mf-btn mf-btn-save" disabled={createMut.isPending || updateMut.isPending}>
                  {(createMut.isPending || updateMut.isPending) && <span className="mf-spinner" />}
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : <><IconCheck /> {t('common.save')}</>}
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
        loading={deleteMut.isPending}
      />
    </div>
  )
}
