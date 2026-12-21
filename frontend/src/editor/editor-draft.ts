import { isInviteSitePalette } from "@invite/shared";
import { isInviteState, type InviteState } from "@/lib/invite-state";
import type { InvitePalette } from "@/lib/invite-theme";

export const editorDraftStorageKey = "invite.editor.draft.v1";
const editorMediaDatabaseName = "invite.editor.media.v1";
const editorMediaStoreName = "media";
const editorMusicStorageKey = "current-music";

export type EditorDraft = {
  templateId?: string;
  customPalette: InvitePalette;
  hasLocalMusic: boolean;
  invite: InviteState;
  version: 2;
};

/** Raw localStorage envelope: version 1 drafts are still read and migrated to 2. */
type StoredDraft = {
  templateId?: unknown;
  customPalette?: unknown;
  hasLocalMusic?: unknown;
  invite?: unknown;
  version?: unknown;
};

function isLocalMusicSource(value: string) {
  return value.startsWith("data:audio/");
}

function openEditorMediaDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const request = window.indexedDB.open(editorMediaDatabaseName, 1);

    request.addEventListener("error", () => resolve(null));
    request.addEventListener("upgradeneeded", () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(editorMediaStoreName)) {
        database.createObjectStore(editorMediaStoreName);
      }
    });
    request.addEventListener("success", () => resolve(request.result));
  });
}

async function saveLocalMusic(musicUrl: string) {
  const database = await openEditorMediaDatabase();

  if (!database) {
    return;
  }

  try {
    await new Promise<void>((resolve) => {
      const transaction = database.transaction(editorMediaStoreName, "readwrite");
      transaction.addEventListener("abort", () => resolve());
      transaction.addEventListener("complete", () => resolve());
      transaction.addEventListener("error", () => resolve());
      transaction.objectStore(editorMediaStoreName).put(musicUrl, editorMusicStorageKey);
    });
  } finally {
    database.close();
  }
}

export { isLocalMusicSource, saveLocalMusic };

export async function readLocalMusic() {
  const database = await openEditorMediaDatabase();

  if (!database) {
    return null;
  }

  try {
    return await new Promise<string | null>((resolve) => {
      const transaction = database.transaction(editorMediaStoreName, "readonly");
      const request = transaction.objectStore(editorMediaStoreName).get(editorMusicStorageKey);

      request.addEventListener("error", () => resolve(null));
      request.addEventListener("success", () => {
        resolve(typeof request.result === "string" ? request.result : null);
      });
    });
  } finally {
    database.close();
  }
}

async function removeLocalMusic() {
  const database = await openEditorMediaDatabase();

  if (!database) {
    return;
  }

  try {
    await new Promise<void>((resolve) => {
      const transaction = database.transaction(editorMediaStoreName, "readwrite");
      transaction.addEventListener("abort", () => resolve());
      transaction.addEventListener("complete", () => resolve());
      transaction.addEventListener("error", () => resolve());
      transaction.objectStore(editorMediaStoreName).delete(editorMusicStorageKey);
    });
  } finally {
    database.close();
  }
}

export function readEditorDraft(): EditorDraft | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const storedDraft = window.localStorage.getItem(editorDraftStorageKey);

    if (!storedDraft) {
      return null;
    }

    // Nothing from localStorage is trusted; optional chaining also covers a non-object value.
    const draft = JSON.parse(storedDraft) as StoredDraft | null;

    if (
      (draft?.version === 1 || draft?.version === 2) &&
      isInviteState(draft.invite) &&
      isInviteSitePalette(draft.customPalette)
    ) {
      return {
        templateId: typeof draft.templateId === "string" ? draft.templateId : undefined,
        customPalette: draft.customPalette,
        hasLocalMusic:
          (draft.version === 2 && draft.hasLocalMusic === true) ||
          isLocalMusicSource(draft.invite.musicUrl),
        invite: draft.invite,
        version: 2,
      };
    }
  } catch {
    return null;
  }

  return null;
}

export function saveEditorDraft(draft: EditorDraft) {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const musicUrl = draft.invite.musicUrl;
    const shouldStoreLocalMusic = draft.hasLocalMusic && isLocalMusicSource(musicUrl);

    if (shouldStoreLocalMusic) {
      void saveLocalMusic(musicUrl);
    } else if (!draft.hasLocalMusic) {
      void removeLocalMusic();
    }

    window.localStorage.setItem(
      editorDraftStorageKey,
      JSON.stringify({
        ...draft,
        invite: shouldStoreLocalMusic ? { ...draft.invite, musicUrl: "" } : draft.invite,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

const editorDraftSiteStorageKey = "invite.editor.draft-site.v1";

/**
 * The unpaid site made from this draft so the couple can fill in guests before
 * paying. Checkout then pays for that very site, so the list stays with it.
 */
export function readEditorDraftSiteId() {
  try {
    return window.localStorage.getItem(editorDraftSiteStorageKey);
  } catch {
    return null;
  }
}

export function saveEditorDraftSiteId(siteId: string | null) {
  try {
    if (siteId) {
      window.localStorage.setItem(editorDraftSiteStorageKey, siteId);
    } else {
      window.localStorage.removeItem(editorDraftSiteStorageKey);
    }
  } catch {
    // Private mode: the list still works, checkout just creates another draft.
  }
}
