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

export function rememberPurchaseTermsBeforeLogin(
  storage: Pick<Storage, "setItem">,
  returnTo: string,
) {
  try {
    storage.setItem(PURCHASE_TERMS_KEY, returnTo);
  } catch {}
}

export function hasPurchaseTermsBeforeLogin(
  storage: Pick<Storage, "getItem">,
  returnTo: string,
): boolean {
  try {
    return storage.getItem(PURCHASE_TERMS_KEY) === returnTo;
  } catch {
    return false;
  }
}

export function clearPurchaseTermsBeforeLogin(storage: Pick<Storage, "removeItem">) {
  try {
    storage.removeItem(PURCHASE_TERMS_KEY);
  } catch {}
}
