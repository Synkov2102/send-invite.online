import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PublishedInviteSiteView from "@/components/published-invite-site";
import { buildLoginUrl } from "@/editor/lib/editor-auth-redirect";
import { getAuthSessionToken, getCurrentUser } from "@/lib/auth";
import { getGuestInvitePreview } from "@/lib/backend-api";
import { getInviteTemplate } from "@/lib/invite-templates";
import { createPageMetadata, privateRobots } from "@/lib/seo";
import styles from "./page.module.css";

export const metadata: Metadata = createPageMetadata({
  title: "Как видит гость",
  description: "Предпросмотр именного приглашения гостя.",
  path: "/dashboard",
  robots: privateRobots,
});

export const dynamic = "force-dynamic";

type GuestPreviewPageProps = {
  params: Promise<{ guestId: string; id: string }>;
};

/**
 * The couple's look at one guest's personal page: the greeting, seat and hall map
 * as the guest will get them, also before publication. Answers are not saved here.
 */
export default async function GuestPreviewPage({ params }: GuestPreviewPageProps) {
  const [user, sessionToken, { guestId, id }] = await Promise.all([
    getCurrentUser(),
    getAuthSessionToken(),
    params,
  ]);

  if (!user || !sessionToken) {
    redirect(buildLoginUrl(`/dashboard/sites/${id}/guests/${guestId}`));
  }

  const invite = await getGuestInvitePreview(id, guestId, sessionToken).catch(() => null);

  if (!invite) {
    notFound();
  }

  const template = getInviteTemplate(invite.site.templateId);

  return (
    <>
      <div className={styles.bar} role="status">
        <Link href={`/dashboard/sites/${id}/guests`}>
          <ArrowLeft aria-hidden size={14} />
          Гости
        </Link>
        <span>
          Так приглашение увидит <strong>{invite.guest.displayName}</strong>. Ответ отсюда не
          сохранится.
        </span>
      </div>
      <PublishedInviteSiteView guest={invite.guest} site={invite.site} template={template} />
    </>
  );
}
