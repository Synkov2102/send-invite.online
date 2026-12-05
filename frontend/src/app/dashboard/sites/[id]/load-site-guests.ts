import "server-only";
import { notFound, redirect } from "next/navigation";
import { buildLoginUrl } from "@/editor/lib/editor-auth-redirect";
import { getAuthSessionToken, getCurrentUser } from "@/lib/auth";
import { getInviteGuests, getInviteSeating, getManagedInviteSite } from "@/lib/backend-api";

/** The «Гости» and «Рассадка» pages: the owner's site, its guests and seating. */
export async function loadSiteGuests(params: Promise<{ id: string }>, page: "guests" | "seating") {
  const [user, sessionToken, { id }] = await Promise.all([
    getCurrentUser(),
    getAuthSessionToken(),
    params,
  ]);

  if (!user || !sessionToken) {
    redirect(buildLoginUrl(`/dashboard/sites/${id}/${page}`));
  }

  const data = await Promise.all([
    getManagedInviteSite(id, sessionToken),
    getInviteGuests(id, sessionToken),
    getInviteSeating(id, sessionToken),
  ]).catch(() => null);

  if (!data) {
    notFound();
  }

  const [site, { guests, limit }, seating] = data;

  return { guests, limit, seating, site, user };
}
