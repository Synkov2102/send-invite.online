import { useEffect, useEffectEvent, useRef, useState } from "react";
import { GuestsRequestError, saveInviteSeating } from "@/lib/api/guests";
import type { InviteSeating } from "@/lib/invite-guest-types";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

const SAVE_DELAY_MS = 600;
const RETRY_DELAY_MS = 5000;

/**
 * Saves the plan 0.6 s after the last edit. Saves run one after another so each
 * sends the version the previous one returned; an edit still waiting when the
 * editor closes is sent right away, and closing the tab mid-save asks first.
 * A failed save is retried every few seconds and keeps the tab-close warning on.
 */
export function useSeatingAutosave(
  siteId: string,
  initialVersion: number,
  plan: Omit<InviteSeating, "version">,
  revision: number,
) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const versionRef = useRef(initialVersion);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  // An edit still waiting out the debounce, and how many saves are queued or running.
  const pendingPlanRef = useRef<typeof plan | null>(null);
  const queuedSavesRef = useRef(0);
  // The newest plan the server has not accepted: the failed save waits here for a retry.
  const unsavedPlanRef = useRef<typeof plan | null>(null);

  function enqueueSave(snapshot: typeof plan, keepalive = false) {
    queuedSavesRef.current += 1;
    setStatus("saving");
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      try {
        const saved = await saveInviteSeating(
          siteId,
          { ...snapshot, version: versionRef.current },
          keepalive,
        );

        versionRef.current = saved.version;
        setError(null);

        // «Сохранено» only once nothing newer is waiting behind this save.
        if (queuedSavesRef.current === 1 && !pendingPlanRef.current) {
          unsavedPlanRef.current = null;
          setStatus("saved");
        }
      } catch (saveError) {
        unsavedPlanRef.current = snapshot;
        setError(saveError instanceof Error ? saveError.message : "Не удалось сохранить рассадку.");
        setStatus("error");

        // A lost connection, a server hiccup or the rate limit (429) heals on its own;
        // a refused plan (conflict, invalid) would only be refused again.
        if (
          !(
            saveError instanceof GuestsRequestError &&
            saveError.status < 500 &&
            saveError.status !== 429
          )
        ) {
          window.setTimeout(() => {
            if (
              unsavedPlanRef.current === snapshot &&
              !pendingPlanRef.current &&
              queuedSavesRef.current === 0
            ) {
              enqueueSave(snapshot);
            }
          }, RETRY_DELAY_MS);
        }
      } finally {
        queuedSavesRef.current -= 1;
      }
    });
  }

  const startSave = useEffectEvent((snapshot: typeof plan) => enqueueSave(snapshot));

  useEffect(() => {
    if (revision === 0) {
      return;
    }

    const snapshot = plan;

    pendingPlanRef.current = snapshot;

    const timer = window.setTimeout(() => {
      pendingPlanRef.current = null;
      startSave(snapshot);
    }, SAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [plan, revision]);

  // Leaving mid-debounce must not drop the last edit: send it right away.
  const flushPendingSave = useEffectEvent(() => {
    const pending = pendingPlanRef.current ?? unsavedPlanRef.current;

    if (pending) {
      pendingPlanRef.current = null;
      enqueueSave(pending, true);
    }
  });

  useEffect(() => {
    // Closing the tab while a save is pending or running: ask the browser to confirm.
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (pendingPlanRef.current || unsavedPlanRef.current || queuedSavesRef.current > 0) {
        event.preventDefault();
      }
    }

    function handlePageHide() {
      flushPendingSave();
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
      // In-app navigation unmounts the editor: save what is left.
      flushPendingSave();
    };
  }, []);

  return {
    error,
    /** Shows a failure of another request (the visibility switch) in the same place. */
    reportError(message: string) {
      setError(message);
      setStatus("error");
    },
    status,
  };
}
