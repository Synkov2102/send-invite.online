import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import PublishedInviteSiteView from "@/components/published-invite-site";
import { getPersonalInvite } from "@/lib/backend-api";
import { createInviteSiteMetadata } from "@/lib/invite-metadata";
import { getInviteTemplate } from "@/lib/invite-templates";
import { createPageMetadata, privateRobots } from "@/lib/seo";

export const dynamic = "force-dynamic";

type PersonalInvitePageProps = {
  params: Promise<{ token: string }>;
};

// Metadata and the page share one backend call per request.
const loadPersonalInvite = cache(getPersonalInvite);

export async function generateMetadata({ params }: PersonalInvitePageProps): Promise<Metadata> {
  const { token } = await params;
  const invite = await loadPersonalInvite(token);

  if (!invite) {
    return createPageMetadata({
      title: "Приглашение не найдено",
      description: "Персональное приглашение не найдено или больше не доступно.",
      path: "/",
      robots: privateRobots,
    });
  }

  return createInviteSiteMetadata(invite.site);
}

export default async function PersonalInvitePage({ params }: PersonalInvitePageProps) {
  const { token } = await params;
  const invite = await loadPersonalInvite(token);

  if (!invite) {
    notFound();
  }

  const template = getInviteTemplate(invite.site.templateId);

  if (template.id !== invite.site.templateId) {
    notFound();
  }

  return (
    <PublishedInviteSiteView
      guest={invite.guest}
      guestToken={token}
      site={invite.site}
      template={template}
    />
  );
}
