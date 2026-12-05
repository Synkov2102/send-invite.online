"use client";

import { useMemo } from "react";
import {
  getTemplateKind,
  isWideTemplateKind,
  type InviteTemplate,
} from "@/lib/invite-templates";
import type { InviteSitePalette } from "@/lib/invite-site-types";
import type { InviteState } from "@/lib/invite-state";
import { normalizeInviteState } from "@/lib/invite-state";
import { getCalendarDays } from "@/lib/invite-date";
import { alpineRenderer as AlpineRenderer, sharedTemplateRenderers } from "@/invitation-templates/registry";
import { InviteGuestProvider } from "@/invitation-templates/components/guest-context";
import type { PersonalInviteGuest } from "@/lib/invite-guest-types";
import { createInviteVars, createRingColor, inviteImages, templateImagesByKind } from "@/lib/invite-theme";
import baseStyles from "@/styles/invitation-base.module.css";
import responsiveStyles from "@/styles/responsive-shells.module.css";

export type InviteSiteRendererProps = {
  asMain?: boolean;
  className?: string;
  /** Personal-link guest; templates read it through `useInviteGuest`. */
  guest?: PersonalInviteGuest;
  guestToken?: string;
  invite: InviteState;
  palette: InviteSitePalette;
  siteId?: string;
  template: InviteTemplate;
};

export function InviteSiteRenderer({
  asMain = true,
  className,
  guest,
  guestToken,
  invite,
  palette,
  siteId,
  template,
}: InviteSiteRendererProps) {
  const normalizedInvite = useMemo(() => normalizeInviteState(invite), [invite]);
  const templateKind = getTemplateKind(template.id);
  const calendarDays = useMemo(() => getCalendarDays(normalizedInvite.date), [normalizedInvite.date]);
  const inviteVars = useMemo(() => createInviteVars(palette), [palette]);
  const ringColor = useMemo(() => createRingColor(normalizedInvite.ringMetal), [normalizedInvite.ringMetal]);
  const templateImages = templateImagesByKind[templateKind] ?? inviteImages;
  const coverImage = normalizedInvite.coverImageUrl || templateImages.cover;
  const portraitImage = normalizedInvite.portraitImageUrl || templateImages.portrait;
  const venueImage = normalizedInvite.venueImageUrl || templateImages.venue;
  const rootClassName = `${baseStyles.scope} ${responsiveStyles.scope} ${
    className ?? `published-site published-site--${templateKind}`
  }`;
  const Wrapper = asMain ? "main" : "div";

  const sharedProps = {
    calendarDays,
    coverImage,
    invite: normalizedInvite,
    inviteVars,
    portraitImage,
    siteId,
    venueImage,
  };

  const SharedRenderer =
    templateKind !== "alpine" ? sharedTemplateRenderers[templateKind] : null;

  return (
    <Wrapper className={rootClassName} style={inviteVars}>
      <InviteGuestProvider guest={guest} palette={palette} token={guestToken}>
        {templateKind === "alpine" ? (
          <AlpineRenderer
            {...sharedProps}
            coverType={template.coverType}
            ringColor={ringColor}
          />
        ) : SharedRenderer ? (
          <SharedRenderer {...sharedProps} />
        ) : null}
      </InviteGuestProvider>
    </Wrapper>
  );
}

export { isWideTemplateKind };
