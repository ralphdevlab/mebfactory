// Single source of truth for "is this user an admin?". A user is an admin if
// any of these hold:
//   - their role column is "admin" (granted from the admin Customers tab)
//   - their email is @mebfactory.com
//   - their email is listed in ADMIN_EMAILS (comma-separated, case-insensitive)
//   - their email equals ADMIN_EMAIL (older single-address setting)
// Env vars are read on every call so tests/dev servers pick up changes.

export interface AdminCandidate {
  email: string;
  role?: string | null;
}

function envAdminEmails(): string[] {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const single = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (single) list.push(single);
  return list;
}

// True when the email alone makes someone an admin, regardless of role.
// Such admins can't be demoted from the UI - only by changing env vars.
export function isAdminByEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return normalized.endsWith("@mebfactory.com") || envAdminEmails().includes(normalized);
}

export function isAdminUser(user: AdminCandidate | null | undefined): boolean {
  if (!user) return false;
  return user.role === "admin" || isAdminByEmail(user.email);
}
