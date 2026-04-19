/** Friend codes are `username` (unique, lowercase) + exactly four digits. */

export const USERNAME_MIN_LEN = 3;
export const USERNAME_MAX_LEN = 20;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
}

export function validateUsername(norm: string): string | null {
  if (norm.length < USERNAME_MIN_LEN) {
    return `Pick a username at least ${USERNAME_MIN_LEN} characters (letters, numbers, underscore).`;
  }
  if (norm.length > USERNAME_MAX_LEN) {
    return `Usernames can be at most ${USERNAME_MAX_LEN} characters.`;
  }
  if (!/^[a-z0-9_]+$/.test(norm)) {
    return "Use only lowercase letters, numbers, and underscores.";
  }
  return null;
}

export function makeInviteSuffix(): string {
  return `${Math.floor(Math.random() * 10000)}`.padStart(4, "0");
}

export function friendCode(username: string, inviteSuffix: string): string {
  return `${username}${inviteSuffix}`;
}

/** Normalize input when adding a friend (full code: username + 4 digits). */
export function normalizeFriendCodeInput(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidFriendCodeShape(input: string): boolean {
  return /^[a-z0-9_]{3,20}\d{4}$/.test(normalizeFriendCodeInput(input));
}

/** Offline default: unique-enough handle (letters, numbers, underscore). */
export function generateOfflineUsername(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789_";
  let s = "gardener";
  for (let i = 0; i < 5; i++) {
    s += chars[Math.floor(Math.random() * chars.length)]!;
  }
  return normalizeUsername(s);
}

/** Best-effort username from a stored invite code (username + four digits). */
export function inferUsernameFromInviteCode(inviteCode: string): string {
  const c = normalizeFriendCodeInput(inviteCode);
  if (c.length >= 7 && /^\d{4}$/.test(c.slice(-4))) return c.slice(0, -4);
  return "";
}
