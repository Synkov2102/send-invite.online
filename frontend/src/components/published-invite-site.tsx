import { InviteSiteRenderer } from "@/components/invite-site-renderer";
import type { PersonalInviteGuest } from "@/lib/invite-guest-types";
import type { PublishedInviteSite } from "@/lib/invite-site-types";
import type { InviteTemplate } from "@/lib/invite-templates";

export type PublishedInviteSiteViewProps = {
  guest?: PersonalInviteGuest;
  guestToken?: string;
  site: PublishedInviteSite;
  template: InviteTemplate;
};

export default function PublishedInviteSiteView({
  guest,
  guestToken,
  site,
  template,
}: PublishedInviteSiteViewProps) {
  return (
    <InviteSiteRenderer
      guest={guest}
      guestToken={guestToken}
      invite={site.invite}
      palette={site.palette}
      siteId={site.id}
      template={template}
    />
  );
}
