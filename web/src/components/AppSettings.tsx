import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IS_DEMO } from '../demo'
import { useAuth } from '../lib/auth'
import {
  canInstall, currentSubscription, disablePush, enablePush, isInstalled, onInstallAvailable, promptInstall, pushSupported,
} from '../lib/push'

/** Install-app button for everyone; notification switch for managers. */
export function AppSettings() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const [installable, setInstallable] = useState(canInstall())
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => onInstallAvailable(() => setInstallable(true)), [])
  useEffect(() => {
    currentSubscription().then((s) => setSubscribed(!!s)).catch(() => undefined)
  }, [])

  if (IS_DEMO) return null
  const installed = isInstalled()

  async function toggle() {
    if (!profile) return
    setBusy(true)
    setMessage('')
    try {
      if (subscribed) {
        await disablePush()
        setSubscribed(false)
      } else if (await enablePush(profile.id)) {
        setSubscribed(true)
      } else {
        setMessage(t('settings.notifyDenied'))
      }
    } catch {
      setMessage(t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="card stack">
        <h2 style={{ margin: 0 }}>📲 {t('settings.app')}</h2>
        {installed ? (
          <p className="notice" style={{ margin: 0 }}>{t('settings.installed')}</p>
        ) : (
          <>
            {installable && (
              <button className="primary" onClick={() => void promptInstall().then(() => setInstallable(false))}>
                {t('settings.install')}
              </button>
            )}
            <p className="muted" style={{ margin: 0 }}>{t('settings.installAndroid')}</p>
            <p className="muted" style={{ margin: 0 }}>{t('settings.installIphone')}</p>
          </>
        )}
      </section>
      {profile?.role === 'manager' && (
        <section className="card stack">
          <h2 style={{ margin: 0 }}>🔔 {t('settings.notifications')}</h2>
          <p className="muted" style={{ margin: 0 }}>{t('settings.notifyHint')}</p>
          {!pushSupported() ? (
            <p className="warning" style={{ margin: 0 }}>{t('settings.notifyUnsupported')}</p>
          ) : (
            <>
              {subscribed && <p className="notice" style={{ margin: 0 }}>{t('settings.notifyEnabled')}</p>}
              <button className={subscribed ? '' : 'primary'} disabled={busy} onClick={() => void toggle()}>
                {t(subscribed ? 'settings.notifyOff' : 'settings.notifyOn')}
              </button>
            </>
          )}
          {message && <p className="error" role="alert" style={{ margin: 0 }}>{message}</p>}
        </section>
      )}
    </>
  )
}
