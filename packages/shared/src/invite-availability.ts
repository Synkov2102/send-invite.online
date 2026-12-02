const DAY_MS = 24 * 60 * 60 * 1000;
const MOSCOW_OFFSET_MS = 3 * 60 * 60 * 1000;
export const INVITE_ACCESS_DAYS_AFTER_EVENT = 10;

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const timestamp = Date.parse(`${value}T00:00:00.000Z`);

  return !Number.isNaN(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

export function getInviteAccessExpiresAt(value: string) {
  if (!isIsoDate(value)) {
    return null;
  }

  const eventDayStartMs = Date.parse(`${value}T00:00:00.000Z`);
  const expiresAtMs =
    eventDayStartMs + (INVITE_ACCESS_DAYS_AFTER_EVENT + 1) * DAY_MS - MOSCOW_OFFSET_MS;

  return new Date(expiresAtMs);
}

export function isInviteAccessExpired(value: string, now = new Date()) {
  const expiresAt = getInviteAccessExpiresAt(value);

  return expiresAt !== null && expiresAt.getTime() <= now.getTime();
}

/**
 * Whether the owner can no longer change the site, its guests or seating. Only a
 * paid site runs out: an unpaid draft can still get its real date and be paid.
 */
export function isSiteAccessExpired(site: { invite: { date: string }; isPaid: boolean }) {
  return site.isPaid && isInviteAccessExpired(site.invite.date);
}
