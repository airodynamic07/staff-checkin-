import { expect, it } from 'vitest'
import { urlBase64ToUint8Array } from './push'

it('decodes a base64url VAPID key', () => {
  expect(Array.from(urlBase64ToUint8Array('AQID_w'))).toEqual([1, 2, 3, 255])
})
