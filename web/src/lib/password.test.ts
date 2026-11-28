import { expect, it } from 'vitest'
import { needsOwnPassword } from './password'

it('asks people with a manager-set password to choose their own', () => {
  expect(needsOwnPassword({ user_metadata: { must_change_password: true } })).toBe(true)
  expect(needsOwnPassword({ user_metadata: { must_change_password: false } })).toBe(false)
  expect(needsOwnPassword({ user_metadata: {} })).toBe(false)
  expect(needsOwnPassword(null)).toBe(false)
})
