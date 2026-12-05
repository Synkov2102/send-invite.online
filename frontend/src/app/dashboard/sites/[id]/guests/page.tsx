import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import CommerceFooter from "@/components/commerce-footer";
import GuestManager from "@/components/guest-manager";
import PageShellProvider from "@/components/page-shell";
import SiteHeader from "@/components/site-header";
import { createPageMetadata, privateRobots } from "@/lib/seo";
import dashboardStyles from "@/styles/dashboard.module.css";
import { loadSiteGuests } from "../load-site-guests";

export const metadata: Metadata = createPageMetadata({
  title: "Гости",
  description: "Список гостей, именные ссылки и рассадка по столам.",
  path: "/dashboard",
  robots: privateRobots,
});

export const dynamic = "force-dynamic";

type GuestsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function GuestsPage({ params }: GuestsPageProps) {
  const { guests, limit, seating, site, user } = await loadSiteGuests(params, "guests");

  return (
    <div className={`${dashboardStyles.scope} dashboard-page`}>
      <SiteHeader initialUser={user} />

      <PageShellProvider as="main" className="dashboard-shell" width="wide">
        <header className="dashboard-heading">
          <div>
            <p>
              <Link href="/dashboard">
                <ArrowLeft aria-hidden size={12} /> Мои сайты
              </Link>
            </p>
            <h1>Гости</h1>
            <span>
              {site.invite.groom} &amp; {site.invite.bride} · общая ссылка для всех и именные —
              для тех, кого добавите в список.
            </span>
          </div>
        </header>

        <GuestManager
          accessExpired={site.accessExpired}
          initialGuests={guests}
          initialSeating={seating}
          isPaid={site.isPaid}
          isPublished={site.isPublished}
          limit={limit}
          rsvpEnabled={site.invite.showRsvp}
          showSeating={site.invite.showSeating === true}
          siteId={site.id}
        />
      </PageShellProvider>
      <CommerceFooter />
    </div>
  );
}
