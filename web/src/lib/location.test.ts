import { describe, expect, it } from 'vitest'
import { distanceMeters, FAR_METERS, locationFlag } from './location'
import { makeVisit, siteA } from './fixtures'

const site = { ...siteA, lat: 13.7383, lng: 100.5622 }

describe('distanceMeters', () => {
  it('is about 111 m per 0.001° of latitude', () => {
    const d = distanceMeters(13.7383, 100.5622, 13.7393, 100.5622)
    expect(d).toBeGreaterThan(105)
    expect(d).toBeLessThan(117)
  })
  it('is zero for the same point', () => {
    expect(distanceMeters(13.7, 100.5, 13.7, 100.5)).toBe(0)
  })
})

describe('locationFlag', () => {
  it('uses a 300 m limit', () => {
    expect(FAR_METERS).toBe(300)
  })
  it('no flag when check-in and check-out are near the site', () => {
    const v = makeVisit({ project: site, in_lat: 13.7385, in_lng: 100.5623, out_lat: 13.7381, out_lng: 100.5620 })
    expect(locationFlag(v)).toEqual({ kind: null, meters: expect.any(Number) })
  })
  it('far when check-in is more than 300 m away', () => {
    const v = makeVisit({ project: site, in_lat: 13.7563, in_lng: 100.5018, out_lat: 13.7383, out_lng: 100.5622 })
    const f = locationFlag(v)
    expect(f.kind).toBe('far')
    expect(f.meters).toBeGreaterThan(6000)
  })
  it('far when only check-out is away', () => {
    const v = makeVisit({ project: site, in_lat: 13.7383, in_lng: 100.5622, out_lat: 13.7483, out_lng: 100.5622 })
    expect(locationFlag(v).kind).toBe('far')
  })
  it('no_gps when the phone gave no location at check-in', () => {
    const v = makeVisit({ project: site, in_lat: null, in_lng: null })
    expect(locationFlag(v).kind).toBe('no_gps')
  })
  it('no_gps when a closed visit has no check-out location', () => {
    const v = makeVisit({ project: site, in_lat: 13.7383, in_lng: 100.5622, out_lat: null, out_lng: null })
    expect(locationFlag(v).kind).toBe('no_gps')
  })
  it('open visit without check-out location is fine', () => {
    const v = makeVisit({ project: site, in_lat: 13.7383, in_lng: 100.5622, check_out_at: null })
    expect(locationFlag(v).kind).toBe(null)
  })
  it('auto-closed check-out has no location by design and is not flagged for it', () => {
    const v = makeVisit({ project: site, in_lat: 13.7383, in_lng: 100.5622, out_lat: null, out_lng: null, auto_closed: 'end_of_day' })
    expect(locationFlag(v).kind).toBe(null)
  })
  it('no flag at all when the site has no location saved', () => {
    const v = makeVisit({ in_lat: 13.7563, in_lng: 100.5018, out_lat: 13.7563, out_lng: 100.5018 })
    expect(locationFlag(v)).toEqual({ kind: null, meters: null })
  })
})
