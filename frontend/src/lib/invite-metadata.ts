import type { Metadata } from "next";
import { getInviteSocialImagePath } from "@/lib/invite-social-image";
import type { PublishedInviteSite } from "@/lib/invite-site-types";
import { formatDate } from "@/lib/invite-date";
import { createPageMetadata, privateRobots } from "@/lib/seo";

function buildInviteDescription(invite: PublishedInviteSite["invite"]) {
  const dateLabel = formatDate(invite.date);
  const venueLabel = [invite.venue, invite.city].filter(Boolean).join(", ");

  return `Свадебное приглашение ${invite.groom} и ${invite.bride}. ${dateLabel}${venueLabel ? ` · ${venueLabel}` : ""}.`;
}

/**
 * Shared by the public and personal links. Personal links reuse the public
 * path and never mention the guest, so link previews stay generic.
 */
export function createInviteSiteMetadata(site: PublishedInviteSite): Metadata {
  return createPageMetadata({
    title: `${site.invite.groom} & ${site.invite.bride}`,
    description: buildInviteDescription(site.invite),
    path: `/invite/sites/${site.id}`,
    images: [getInviteSocialImagePath(site)],
    robots: privateRobots,
    type: "article",
  });
}
