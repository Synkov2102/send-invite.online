import type { InviteGuestInput, InviteSeating, ManagedInviteGuest } from "@/lib/invite-guest-types";

type ApiError = { error?: string };

/** Carries the HTTP status, so a caller can tell a version conflict from a lost connection. */
export class GuestsRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Browsers refuse `keepalive` bodies over 64 KB, so bigger plans go as a normal request. */
const KEEPALIVE_BODY_LIMIT = 60_000;

function guestsPath(siteId: string, guestId?: string) {
  const base = `/api/sites/${encodeURIComponent(siteId)}/guests`;

  return guestId ? `${base}/${encodeURIComponent(guestId)}` : base;
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: init.body ? { "Content-Type": "application/json" } : undefined,
  });
  const result = (await response.json().catch(() => ({}))) as T & ApiError;

  if (!response.ok) {
    throw new GuestsRequestError(
      result.error ?? "Не удалось сохранить изменения. Попробуйте ещё раз.",
      response.status,
    );
  }

  return result;
}

export function createInviteGuests(siteId: string, guests: InviteGuestInput[]) {
  return requestJson<{ guests: ManagedInviteGuest[] }>(guestsPath(siteId), {
    body: JSON.stringify({ guests }),
    method: "POST",
  });
}

export function updateInviteGuest(siteId: string, guestId: string, guest: InviteGuestInput) {
  return requestJson<ManagedInviteGuest>(guestsPath(siteId, guestId), {
    body: JSON.stringify(guest),
    method: "PATCH",
  });
}

export function regenerateInviteGuestLink(siteId: string, guestId: string) {
  return requestJson<ManagedInviteGuest>(`${guestsPath(siteId, guestId)}/token`, {
    method: "POST",
  });
}

/** Marks many guests sent at once, after the couple copied all unsent invitations. */
export function markInviteGuestsSent(siteId: string, guestIds: string[]) {
  return requestJson<{ guestIds: string[]; sentAt: string }>(`${guestsPath(siteId)}/sent`, {
    body: JSON.stringify({ guestIds }),
    method: "POST",
  });
}

/** Sets or clears the «отправлено» mark. */
export function setInviteGuestSent(siteId: string, guestId: string, isSent: boolean) {
  return requestJson<ManagedInviteGuest>(`${guestsPath(siteId, guestId)}/sent`, {
    method: isSent ? "POST" : "DELETE",
  });
}

export function deleteInviteGuest(siteId: string, guestId: string) {
  return requestJson<{ id: string }>(guestsPath(siteId, guestId), { method: "DELETE" });
}

/** `keepalive` lets the last save finish while the page is closing. */
export function saveInviteSeating(siteId: string, seating: InviteSeating, keepalive = false) {
  const body = JSON.stringify(seating);

  return requestJson<InviteSeating>(`${guestsPath(siteId)}/seating`, {
    body,
    keepalive: keepalive && new TextEncoder().encode(body).length < KEEPALIVE_BODY_LIMIT,
    method: "PUT",
  });
}

export function setSeatingVisibility(siteId: string, showSeating: boolean) {
  return requestJson<{ showSeating: boolean }>(`${guestsPath(siteId)}/seating/visibility`, {
    body: JSON.stringify({ showSeating }),
    method: "PATCH",
  });
}
