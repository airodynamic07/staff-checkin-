// Accounts a manager creates start with a password the manager chose; the
// person is reminded to set their own until they do.
export function needsOwnPassword(user: { user_metadata?: Record<string, unknown> } | null | undefined): boolean {
  return user?.user_metadata?.must_change_password === true
}
