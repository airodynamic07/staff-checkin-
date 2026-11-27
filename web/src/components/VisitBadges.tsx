import { useTranslation } from 'react-i18next'
import { locationFlag } from '../lib/location'
import type { Visit, VisitWithProject } from '../lib/types'

function formatMeters(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`
}

/** Status labels for a visit. `showLocation` adds the manager-only location check. */
export function VisitBadges({ visit, showLocation = false }: { visit: Visit | VisitWithProject; showLocation?: boolean }) {
  const { t } = useTranslation()
  const flag = showLocation && 'project' in visit ? locationFlag(visit) : null
  return (
    <>
      {visit.auto_closed && (
        <span className={visit.edited_at ? 'badge ok' : 'badge'}>
          {t(`visit.autoClosed.${visit.auto_closed}`)}
          {visit.edited_at ? ` · ${t('visit.fixed')}` : ''}
        </span>
      )}
      {!visit.auto_closed && visit.edited_at && <span className="badge ok">{t('visit.edited')}</span>}
      {flag?.kind === 'far' && flag.meters != null && (
        <span className="badge danger">⚠ {t('visit.far', { distance: formatMeters(flag.meters) })}</span>
      )}
      {flag?.kind === 'no_gps' && <span className="badge danger">⚠ {t('visit.noGps')}</span>}
      {showLocation && visit.device_flag === 'new_phone' && <span className="badge danger">📱 {t('visit.newPhone')}</span>}
      {showLocation && visit.device_flag === 'shared_phone' && <span className="badge danger">📱 {t('visit.sharedPhone')}</span>}
    </>
  )
}
