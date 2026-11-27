// A random id this phone keeps, so the server can tell when someone scans
// from a different phone than usual.
const KEY = 'device-id'
let memo: string | null = null

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

export function getDeviceId(): string {
  if (memo) return memo
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return (memo = saved)
    memo = newId()
    localStorage.setItem(KEY, memo)
  } catch {
    memo ??= newId()
  }
  return memo
}
