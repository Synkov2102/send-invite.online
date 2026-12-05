import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublishedInviteSiteView from "@/components/published-invite-site";
import { getPublishedInviteSite } from "@/lib/backend-api";
import { createInviteSiteMetadata } from "@/lib/invite-metadata";
import { getInviteTemplate } from "@/lib/invite-templates";
import { createPageMetadata, privateRobots } from "@/lib/seo";

export const dynamic = "force-dynamic";

type InviteSitePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: InviteSitePageProps): Promise<Metadata> {
  const { id } = await params;
  const site = await getPublishedInviteSite(id);

  if (!site) {
    return createPageMetadata({
      title: "Сайт не найден",
      description: "Опубликованный сайт-приглашение не найден.",
      path: `/invite/sites/${id}`,
      robots: privateRobots,
    });
  }

  return createInviteSiteMetadata(site);
}

export default async function InviteSitePage({ params }: InviteSitePageProps) {
  const { id } = await params;
  const site = await getPublishedInviteSite(id);

  if (!site) {
    notFound();
  }

  const template = getInviteTemplate(site.templateId);

  if (template.id !== site.templateId) {
    notFound();
  }

  return <PublishedInviteSiteView site={site} template={template} />;
}
