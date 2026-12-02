import "server-only";

import {
  INVITE_SITE_PRICE_RUB,
  isSitePricing,
  type PartnerPromoCode,
  type PartnerPromoStats,
} from "@invite/shared";
import type { InviteSitePricing } from "@/lib/commerce";
import { getIncomingForwardedForHeaders } from "@/lib/forwarded-for";
import {
  isPersonalInvite,
  type InviteSeating,
  type ManagedInviteGuest,
  type PersonalInvite,
} from "@/lib/invite-guest-types";
import { isPublishedInviteSite, type PublishedInviteSite } from "@/lib/invite-site-types";
import { getServerApiBaseUrl } from "@/lib/server-api-base-url";

export { getServerApiBaseUrl };
export type { InviteSitePricing };

const fallbackPricing: InviteSitePricing = {
  currentPriceRub: INVITE_SITE_PRICE_RUB,
  originalPriceRub: null,
};

/** Revalidated periodically so a price change via the CLI script shows up without a redeploy. */
export async function getInviteSitePricing(): Promise<InviteSitePricing> {
  try {
    const response = await fetch(`${getServerApiBaseUrl()}/api/payments/pricing`, {
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      return fallbackPricing;
    }

    const pricing: unknown = await response.json();

    return isSitePricing(pricing) ? pricing : fallbackPricing;
  } catch {
    return fallbackPricing;
  }
}

export async function getPublishedInviteSite(id: string): Promise<PublishedInviteSite | null> {
  try {
    const response = await fetch(`${getServerApiBaseUrl()}/api/sites/${encodeURIComponent(id)}`, {
      cache: "no-store",
      headers: await getIncomingForwardedForHeaders(),
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}`);
    }

    const site: unknown = await response.json();

    return isPublishedInviteSite(site) ? site : null;
  } catch {
    return null;
  }
}

/**
 * Null only when the link is unknown or closed (404). Any other failure throws,
 * so the guest sees «try again» instead of «invitation not found».
 */
export async function getPersonalInvite(token: string): Promise<PersonalInvite | null> {
  const response = await fetch(
    `${getServerApiBaseUrl()}/api/invites/${encodeURIComponent(token)}`,
    {
      cache: "no-store",
      headers: await getIncomingForwardedForHeaders(),
    },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Backend responded with ${response.status}`);
  }

  const invite: unknown = await response.json();

  return isPersonalInvite(invite) ? invite : null;
}

export type OwnedInviteSite = {
  accessExpired: boolean;
  /** Unpaid, with a payment still on its way (SBP can take minutes). */
  isPaymentPending?: boolean;
  bride: string;
  createdAt: string;
  date: string;
  groom: string;
  id: string;
  isPaid: boolean;
  isPublished: boolean;
  rsvpEnabled: boolean;
  responseCount: number;
  templateId: string;
  url: string;
};

export type ManagedInviteSite = PublishedInviteSite & {
  /** Paid and past its access period: the site, guests and seating are read-only. */
  accessExpired: boolean;
  isPaid: boolean;
  isPublished: boolean;
};

export type InviteResponseData = {
  questions: string[];
  responses: Array<{
    answers: Array<{
      question: string;
      questionIndex: number;
      values: string[];
    }>;
    /** Families on personal links: «2 из 3: Анна, Сергей». */
    attendance?: string;
    createdAt: string;
    guestName: string;
    id: string;
    updatedAt: string;
  }>;
  site: {
    bride: string;
    date: string;
    groom: string;
    id: string;
  };
};

async function fetchAuthorizedJson<T>(path: string, sessionToken: string): Promise<T> {
  const response = await fetch(`${getServerApiBaseUrl()}${path}`, {
    cache: "no-store",
    headers: {
      ...(await getIncomingForwardedForHeaders()),
      Authorization: `Bearer ${sessionToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Backend responded with ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function getOwnedInviteSites(sessionToken: string) {
  const data = await fetchAuthorizedJson<{ sites: OwnedInviteSite[] }>(
    "/api/sites/mine",
    sessionToken,
  );

  return data.sites;
}

export async function getPartnerCodes(sessionToken: string) {
  const data = await fetchAuthorizedJson<{ codes: PartnerPromoCode[] }>(
    "/api/partner/codes",
    sessionToken,
  );

  return data.codes;
}

export function getPartnerPromoStats(
  promoId: string,
  range: { from: string; to: string },
  sessionToken: string,
) {
  const query = new URLSearchParams(range);

  return fetchAuthorizedJson<PartnerPromoStats>(
    `/api/partner/codes/${encodeURIComponent(promoId)}/stats?${query}`,
    sessionToken,
  );
}

export function getInviteResponses(siteId: string, sessionToken: string) {
  return fetchAuthorizedJson<InviteResponseData>(
    `/api/sites/${encodeURIComponent(siteId)}/responses`,
    sessionToken,
  );
}

export function getInviteGuests(siteId: string, sessionToken: string) {
  return fetchAuthorizedJson<{ guests: ManagedInviteGuest[]; limit: number }>(
    `/api/sites/${encodeURIComponent(siteId)}/guests`,
    sessionToken,
  );
}

export function getInviteSeating(siteId: string, sessionToken: string) {
  return fetchAuthorizedJson<InviteSeating>(
    `/api/sites/${encodeURIComponent(siteId)}/guests/seating`,
    sessionToken,
  );
}

/** The owner's preview of one guest's personal page, also before publication. */
export function getGuestInvitePreview(siteId: string, guestId: string, sessionToken: string) {
  return fetchAuthorizedJson<PersonalInvite>(
    `/api/sites/${encodeURIComponent(siteId)}/guests/${encodeURIComponent(guestId)}/preview`,
    sessionToken,
  );
}

export function getManagedInviteSite(siteId: string, sessionToken: string) {
  return fetchAuthorizedJson<ManagedInviteSite>(
    `/api/sites/${encodeURIComponent(siteId)}/manage`,
    sessionToken,
  );
}
