"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { fetchManagedSite, saveInviteSite } from "@/lib/api/sites";
import type { CreateInviteSitePayload } from "@/lib/invite-site-types";
import type { InviteState } from "@/lib/invite-state";
import { readEditorDraftSiteId, saveEditorDraftSiteId } from "./editor-draft";

type DraftSiteResult = { siteId: string } | { error: string; status: number };

/** The draft as the server has it; null once it is paid, deleted or someone else's. */
async function fetchDraftSite(siteId: string) {
  const { site, status } = await fetchManagedSite(siteId);

  if (site) {
    return site.isPaid ? null : site;
  }

  // An expired session or a server error says nothing about the draft: keep it.
  return status === 403 || status === 404 ? null : undefined;
}

/**
 * A new invitation lives in the browser until checkout. To add guests earlier,
 * the couple saves it as an unpaid site: the guest list and seating attach to
 * that site, each visit to them first sends the latest editor state there, and
 * checkout later pays for that very site instead of creating another one.
 * An unpaid site opened by its own link is that draft already.
 */
export function useDraftSite({
  isAuthenticated,
  isPaid,
  onServerSite,
  siteId,
}: {
  isAuthenticated: boolean;
  isPaid: boolean;
  /** The server's copy: the seating page may have switched «Показывать гостю его стол». */
  onServerSite: (invite: InviteState) => void;
  siteId?: string;
}) {
  const [storedSiteId, setStoredSiteId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const draftSiteId = siteId ? (isPaid ? null : siteId) : storedSiteId;

  function forget() {
    saveEditorDraftSiteId(null);
    setStoredSiteId(null);
  }

  const refresh = useEffectEvent(async () => {
    const stored = siteId || !isAuthenticated ? null : readEditorDraftSiteId();

    if (!stored) {
      return;
    }

    const site = await fetchDraftSite(stored);

    if (site) {
      setStoredSiteId(stored);
      onServerSite(site.invite);
    } else if (site === null) {
      forget();
    }
  });

  // On open and on coming back to the tab: the seating page may have switched
  // the seating flag, or the draft may have been paid meanwhile.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state changes only after the fetch resolves
    void refresh();

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);

    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [isAuthenticated, siteId]);

  /** Creates the draft, or sends the latest editor state to the existing one. */
  async function saveDraftSite(payload: CreateInviteSitePayload): Promise<DraftSiteResult> {
    setIsSaving(true);

    try {
      // Another editor tab may have saved a draft already: use that one.
      let targetId = draftSiteId ?? (siteId ? null : readEditorDraftSiteId());

      if (!siteId && targetId && (await fetchDraftSite(targetId)) === null) {
        forget();
        targetId = null;
      }

      const { ok, result, status } = await saveInviteSite(payload, targetId ?? undefined);
      const savedId = result.id ?? targetId;

      if (!ok || !savedId) {
        return { error: result.error ?? "Не удалось сохранить приглашение.", status };
      }

      if (!siteId) {
        saveEditorDraftSiteId(savedId);
        setStoredSiteId(savedId);
      }

      return { siteId: savedId };
    } catch {
      return { error: "Не удалось сохранить приглашение. Проверьте интернет.", status: 0 };
    } finally {
      setIsSaving(false);
    }
  }

  return { draftSiteId, forget, isSaving, saveDraftSite };
}
