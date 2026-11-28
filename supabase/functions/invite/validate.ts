export type Role = "staff" | "manager";
export interface NewAccount {
  email: string;
  full_name: string;
  role: Role;
  password: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

export function validateInvite(body: unknown): NewAccount | null {
  if (!body || typeof body !== "object") return null;
  const { email, full_name, role, password } = body as Record<string, unknown>;
  if (typeof email !== "string" || typeof full_name !== "string" || typeof password !== "string") return null;
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = full_name.trim();
  if (!EMAIL.test(cleanEmail) || cleanName === "") return null;
  if (role !== "staff" && role !== "manager") return null;
  if (password.length < MIN_PASSWORD) return null;
  return { email: cleanEmail, full_name: cleanName, role, password };
}
