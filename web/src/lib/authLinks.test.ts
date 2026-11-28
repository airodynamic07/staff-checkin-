import { expect, it } from 'vitest'
import { passwordLinkTarget } from './authLinks'

it('sends invite and password-reset links to the set-password page', () => {
  expect(passwordLinkTarget('/', '#access_token=abc&type=invite')).toBe('/set-password')
  expect(passwordLinkTarget('/login', '#access_token=abc&type=recovery')).toBe('/set-password')
})

it('leaves other pages alone', () => {
  expect(passwordLinkTarget('/set-password', '#access_token=abc&type=invite')).toBeNull()
  expect(passwordLinkTarget('/', '')).toBeNull()
  expect(passwordLinkTarget('/', '#access_token=abc&type=magiclink')).toBeNull()
})
