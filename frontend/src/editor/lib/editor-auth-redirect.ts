export function getEditorReturnTo(siteId: string | undefined, templateId: string, stepId?: string) {
  const base = siteId
    ? `/editor?site=${encodeURIComponent(siteId)}&template=${encodeURIComponent(templateId)}`
    : `/editor?template=${encodeURIComponent(templateId)}`;

  return stepId ? `${base}&step=${encodeURIComponent(stepId)}` : base;
}

export function buildLoginUrl(returnTo: string) {
  return `/auth?mode=login&returnTo=${encodeURIComponent(returnTo)}`;
}

// The offer checkbox lives in component state and would be empty again after the Yandex ID round trip.
const PURCHASE_TERMS_KEY = "invite.editor.purchaseTermsBeforeLogin";

export function rememberPurchaseTermsBeforeLogin(storage: Pick<Storage, "setItem">) {
  try {
    storage.setItem(PURCHASE_TERMS_KEY, "1");
  } catch {}
}

/** Reads and clears the flag, so it applies to one return from login only. */
export function takePurchaseTermsBeforeLogin(
  storage: Pick<Storage, "getItem" | "removeItem">,
): boolean {
  try {
    const accepted = storage.getItem(PURCHASE_TERMS_KEY) === "1";
    storage.removeItem(PURCHASE_TERMS_KEY);
    return accepted;
  } catch {
    return false;
  }
}
