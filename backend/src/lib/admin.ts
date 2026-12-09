// Single source of truth for "is this user an admin?". A user is an admin
// ONLY if:
//   - their role column is "admin" (granted from the admin Customers tab), or
//   - their email is listed in ADMIN_EMAILS (comma-separated, case-insensitive)
//     or equals ADMIN_EMAIL (older single-address setting, still honoured so
//     existing deployments that only set it don't lose their admin).
// There is deliberately NO email-domain rule: signup doesn't verify email
// ownership, so a domain rule would let anyone self-register as admin.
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

// True when an env var alone makes someone an admin, regardless of role.
// Such admins can't be demoted from the UI - only by changing env vars.
export function isAdminByEmail(email: string): boolean {
  return envAdminEmails().includes(email.trim().toLowerCase());
}

export function isAdminUser(user: AdminCandidate | null | undefined): boolean {
  if (!user) return false;
  return user.role === "admin" || isAdminByEmail(user.email);
}

// Staff addresses can't be claimed through public signup.
export function isReservedEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith("@mebfactory.com");
}
