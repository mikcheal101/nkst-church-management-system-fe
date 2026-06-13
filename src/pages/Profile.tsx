import { useState, useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { authApi, type ProfileUpdateRequest } from '../services/api'

const TABS = ['personalInfo', 'security'] as const
type Tab = (typeof TABS)[number]

const iconStyle: React.CSSProperties = {
  position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)',
  color: 'var(--color-text-muted)', fontSize: '1rem', pointerEvents: 'none',
  lineHeight: 1,
}

const inputWrapStyle: React.CSSProperties = {
  position: 'relative', display: 'flex', alignItems: 'center',
}

function InputWrap({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div style={inputWrapStyle}>
      <span style={iconStyle}>{icon}</span>
      {children}
    </div>
  )
}

export default function Profile() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('personalInfo')

  const [form, setForm] = useState<ProfileUpdateRequest>({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: user?.phoneNumber || '',
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [dirty, setDirty] = useState(false)

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [changingPw, setChangingPw] = useState(false)
  const [pwMessage, setPwMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (user) {
      setForm({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: user.phoneNumber || '',
      })
    }
  }, [user])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setDirty(true)
    setMessage(null)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    const res = await authApi.updateProfile(form)
    setSaving(false)
    if (res.error) {
      setMessage({ type: 'error', text: res.error })
    } else {
      setMessage({ type: 'success', text: t('profile.updateSuccess') })
      setDirty(false)
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    const { currentPassword, newPassword, confirmPassword } = pwForm
    if (newPassword !== confirmPassword) {
      setPwMessage({ type: 'error', text: t('validation.passwordMismatch') })
      return
    }
    if (newPassword.length < 8) {
      setPwMessage({ type: 'error', text: t('validation.passwordMinLength') })
      return
    }
    setChangingPw(true)
    setPwMessage(null)
    const res = await authApi.changePassword({ currentPassword, newPassword })
    setChangingPw(false)
    if (res.error) {
      setPwMessage({ type: 'error', text: res.error })
    } else {
      setPwMessage({ type: 'success', text: t('profile.passwordChanged') })
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">{t('profile.title')}</h2>
          <p className="page-subtitle">{t('profile.description')}</p>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'var(--color-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2rem', color: '#fff', fontWeight: 700,
            flexShrink: 0,
          }}>
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{user?.username}</h3>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
              {user?.roles?.join(', ') || (user?.churchId ? t('profile.churchAdmin') : t('profile.superAdmin'))}
            </p>
          </div>
        </div>

        <div className="tabs">
          {TABS.map((key) => (
            <button key={key} className={`tab${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>
              {t(`profile.tab.${key}`)}
            </button>
          ))}
        </div>

        {tab === 'personalInfo' && (
          <>
            {message && (
              <div className={`alert alert-${message.type}`} style={{ marginBottom: '1.25rem' }}>
                {message.text}
              </div>
            )}
            <form onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-group">
                  <label>{t('members.firstName')}</label>
                  <InputWrap icon="👤">
                    <input name="firstName" value={form.firstName} onChange={handleChange} style={{ paddingLeft: '2.25rem', width: '100%' }} />
                  </InputWrap>
                </div>
                <div className="form-group">
                  <label>{t('members.lastName')}</label>
                  <InputWrap icon="👤">
                    <input name="lastName" value={form.lastName} onChange={handleChange} style={{ paddingLeft: '2.25rem', width: '100%' }} />
                  </InputWrap>
                </div>
              </div>
              <div className="form-group">
                <label>{t('members.email')}</label>
                <InputWrap icon="✉️">
                  <input name="email" type="email" value={form.email} onChange={handleChange} style={{ paddingLeft: '2.25rem', width: '100%' }} />
                </InputWrap>
              </div>
              <div className="form-group">
                <label>{t('auth.phoneNumber')}</label>
                <InputWrap icon="📞">
                  <input name="phoneNumber" value={form.phoneNumber} onChange={handleChange} style={{ paddingLeft: '2.25rem', width: '100%' }} />
                </InputWrap>
              </div>
              <div className="form-group">
                <label>{t('auth.username')}</label>
                <InputWrap icon="🔑">
                  <input value={user?.username || ''} disabled style={{ paddingLeft: '2.25rem', width: '100%' }} />
                </InputWrap>
              </div>
              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
                <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
                {dirty && (
                  <button type="button" className="btn btn-outline" onClick={() => { setDirty(false); setMessage(null); setForm({ firstName: '', lastName: '', email: '', phoneNumber: user?.phoneNumber || '' }) }}>
                    {t('common.cancel')}
                  </button>
                )}
              </div>
            </form>
          </>
        )}

        {tab === 'security' && (
          <>
            {pwMessage && (
              <div className={`alert alert-${pwMessage.type}`} style={{ marginBottom: '1rem' }}>
                {pwMessage.text}
              </div>
            )}
            <form onSubmit={handleChangePassword}>
              <div className="form-group">
                <label>{t('profile.currentPassword')}</label>
                <InputWrap icon="🔒">
                  <input name="currentPassword" type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required style={{ paddingLeft: '2.25rem', width: '100%' }} />
                </InputWrap>
              </div>
              <div className="form-group">
                <label>{t('profile.newPassword')}</label>
                <InputWrap icon="🔒">
                  <input name="newPassword" type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required minLength={8} style={{ paddingLeft: '2.25rem', width: '100%' }} />
                </InputWrap>
              </div>
              <div className="form-group">
                <label>{t('profile.confirmPassword')}</label>
                <InputWrap icon="🔒">
                  <input name="confirmPassword" type="password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required minLength={8} style={{ paddingLeft: '2.25rem', width: '100%' }} />
                </InputWrap>
              </div>
              <div style={{ marginTop: '1.25rem' }}>
                <button type="submit" className="btn btn-primary" disabled={changingPw}>
                  {changingPw ? t('common.saving') : t('profile.updatePassword')}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
