import { beforeEach, expect, it } from 'vitest'
import { getDeviceId } from './device'

beforeEach(() => localStorage.clear())

it('makes one id per phone and keeps it', () => {
  const a = getDeviceId()
  expect(a).toMatch(/^[0-9a-f-]{36}$/)
  expect(getDeviceId()).toBe(a)
  expect(localStorage.getItem('device-id')).toBe(a)
})
