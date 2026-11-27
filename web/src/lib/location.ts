// Flags check-ins and check-outs made far from the site, or without a location.
import type { VisitWithProject } from './types'

/** Scans further than this from the site's saved location are flagged. */
export const FAR_METERS = 300

const EARTH_RADIUS_M = 6371000

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a))
}

export interface LocationFlag {
  kind: null | 'far' | 'no_gps'
  /** Largest distance from the site of the check-in/check-out, if known. */
  meters: number | null
}

export function locationFlag(v: VisitWithProject): LocationFlag {
  const hasIn = v.in_lat != null && v.in_lng != null
  const hasOut = v.out_lat != null && v.out_lng != null
  // A scanned check-out should have a location; an open visit or one closed
  // automatically has none by design.
  const outExpected = v.check_out_at != null && !v.auto_closed
  if (!hasIn || (outExpected && !hasOut)) return { kind: 'no_gps', meters: null }

  const site = v.project
  if (!site || site.lat == null || site.lng == null) return { kind: null, meters: null }

  const dIn = distanceMeters(site.lat, site.lng, v.in_lat!, v.in_lng!)
  const dOut = hasOut ? distanceMeters(site.lat, site.lng, v.out_lat!, v.out_lng!) : 0
  const meters = Math.round(Math.max(dIn, dOut))
  return { kind: meters > FAR_METERS ? 'far' : null, meters }
}
