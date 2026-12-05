import type { Metadata } from "next";
import SeatingEditor from "@/components/seating-editor";
import { createPageMetadata, privateRobots } from "@/lib/seo";
import { loadSiteGuests } from "../load-site-guests";

export const metadata: Metadata = createPageMetadata({
  title: "Рассадка",
  description: "Схема зала и рассадка гостей по столам.",
  path: "/dashboard",
  robots: privateRobots,
});

export const dynamic = "force-dynamic";

type SeatingPageProps = {
  params: Promise<{ id: string }>;
};

/** Full-screen seating editor: no site header or footer, the hall gets the room. */
export default async function SeatingPage({ params }: SeatingPageProps) {
  const { guests, seating, site } = await loadSiteGuests(params, "seating");

  return (
    <SeatingEditor
      couple={`${site.invite.groom} & ${site.invite.bride}`}
      guests={guests}
      initialSeating={seating}
      initialShowSeating={site.invite.showSeating === true}
      isReadOnly={site.accessExpired}
      siteId={site.id}
    />
  );
}
