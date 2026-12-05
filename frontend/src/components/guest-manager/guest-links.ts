import type { ManagedInviteGuest } from "@/lib/invite-guest-types";

export function getGuestUrl(token: string) {
  return `${window.location.origin}/i/${token}`;
}

export const DEFAULT_INVITE_MESSAGE = "{обращение} {имя}! Приглашаем вас на нашу свадьбу.";

/**
 * The text that goes before the link: what the guest sees first in the messenger.
 * The couple's own wording, with «{обращение}» and «{имя}» filled in per guest.
 */
export function getInviteMessage(guest: ManagedInviteGuest, template = DEFAULT_INVITE_MESSAGE) {
  return (template.trim() || DEFAULT_INVITE_MESSAGE)
    .replaceAll("{обращение}", guest.salutation)
    .replaceAll("{имя}", guest.displayName);
}
