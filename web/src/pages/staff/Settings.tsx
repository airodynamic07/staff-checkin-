import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AppSettings } from '../../components/AppSettings'
import { LanguageSwitch } from '../../components/LanguageSwitch'
import { changePassword, updateProfile } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import { errorMessage } from '../../lib/errors'

export default function Settings() {
  const { t } = useTranslation()
  const { profile, session, refreshProfile, signOut } = useAuth()
  const [name, setName] = useState(profile?.full_name ?? '')
  const [message, setMessage] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')

  async function savePassword(e: FormEvent) {
    e.preventDefault()
    if (newPassword.length < 8) {
      setPasswordMessage(t('login.passwordTooShort'))
      return
    }
    try {
      await changePassword(newPassword)
      await supabase.auth.refreshSession()
      setNewPassword('')
      setPasswordMessage(t('settings.passwordSaved'))
    } catch (err) {
      setPasswordMessage(errorMessage(t, err))
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!profile || name.trim() === '') return
    try {
      await updateProfile(profile.id, { full_name: name.trim() })
      await refreshProfile()
      setMessage(t('app.save') + ' ✓')
    } catch (err) {
      setMessage(errorMessage(t, err))
    }
  }

  return (
    <div className="stack">
      <h1>{t('settings.title')}</h1>
      <p className="muted">{session?.user.email}</p>
      <form onSubmit={save} className="stack card">
        <label>
          {t('settings.name')}
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <button className="primary">{t('app.save')}</button>
        {message && <p role="status">{message}</p>}
      </form>
      <form id="password" onSubmit={savePassword} className="stack card">
        <h2 style={{ margin: 0 }}>🔑 {t('settings.passwordTitle')}</h2>
        <label>
          {t('settings.newPassword')}
          <input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </label>
        <button className="primary">{t('app.save')}</button>
        {passwordMessage && <p role="status" style={{ margin: 0 }}>{passwordMessage}</p>}
      </form>
      <AppSettings />
      <div className="row">
        <span>{t('app.language')}</span>
        <LanguageSwitch />
      </div>
      <button className="danger" onClick={() => void signOut()}>{t('app.logout')}</button>
    </div>
  )
}
