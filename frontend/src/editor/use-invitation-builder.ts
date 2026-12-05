"use client";

import { buildListPricing, isInviteAccessExpired } from "@invite/shared";
import { setSeatingVisibility } from "@/lib/api/guests";
import type { PersonalInviteGuest } from "@/lib/invite-guest-types";
import { isWideTemplateKind } from "@/lib/invite-templates";
import { getListPromoPricing, type InviteSitePricing } from "@/lib/commerce";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  createSampleGuest,
  SAMPLE_NAME,
} from "./components/guest-preview-field/guest-preview-field";
import { buildLoginUrl, getEditorReturnTo } from "./lib/editor-auth-redirect";
import { showEditorError } from "./lib/editor-toast";
import { useDraftSite } from "./use-draft-site";
import { useEditorNavigation } from "./use-editor-navigation";
import { useInviteEditorState } from "./use-invite-editor-state";
import { usePromoCode } from "./use-promo-code";
import { usePublishSite } from "./use-publish-site";
import type { InvitationBuilderProps } from "./types";
import { getEditorStepErrors, PAST_DATE_ERROR } from "./validation";

export type { AppliedPromo } from "./use-promo-code";

// Sample hall for the editor preview, laid out by hand so it reads like a real banquet:
// stage and the couple's table at the far wall, dance floor in the middle, guests around it.
const SAMPLE_HALL_SIZE = { length: 14, width: 18 };
const SAMPLE_TABLE_SPOTS = [
  [2.4, 4.5],
  [2.4, 8],
  [2.4, 11.5],
  [7.3, 12],
  [10.7, 12],
  [15.6, 11.5],
  [15.6, 8],
  [15.6, 4.5],
] as const;
const SAMPLE_HALL = [
  ...SAMPLE_TABLE_SPOTS.map(([x, y], index) => ({
    capacity: 10,
    isMine: index === 4,
    name: `Стол ${index + 1}`,
    shape: "round" as const,
    x,
    y,
  })),
  { capacity: 2, isMine: false, name: "Стол молодожёнов", shape: "rect" as const, x: 9, y: 4.3 },
];

const SAMPLE_HALL_OBJECTS = [
  { height: 2.4, kind: "stage" as const, width: 6, x: 9, y: 1.4 },
  { height: 4, kind: "dancefloor" as const, width: 6, x: 9, y: 8 },
];

export function useInvitationBuilder({
  accountEmail,
  initialInvite,
  initialIsFullscreenPreview = false,
  initialIsPaid = false,
  initialPalette,
  initialPaletteId,
  initialPricing,
  initialStep = 0,
  isAuthenticated,
  siteId,
  template,
}: InvitationBuilderProps) {
  const inviteState = useInviteEditorState({
    initialInvite,
    initialPalette,
    initialPaletteId,
    isPaid: initialIsPaid,
    siteId,
    template,
  });

  const [isPublishing, setIsPublishing] = useState(false);
  // Preview-only sample guest: shows how a personal link looks, never saved.
  // A fresh template opens as a guest sees it, so personal links and seating are seen at once.
  const [previewGuest, setPreviewGuest] = useState<PersonalInviteGuest | null>(() =>
    siteId ? null : createSampleGuest(SAMPLE_NAME, "Дорогие"),
  );
  const showSeating = inviteState.effectiveInvite.showSeating === true;
  // Like the real personal link: seats appear only once the couple turns seating on.
  const previewGuestWithSeats = useMemo(
    () =>
      previewGuest && showSeating
        ? {
            ...previewGuest,
            hall: SAMPLE_HALL,
            hallObjects: SAMPLE_HALL_OBJECTS,
            hallSize: SAMPLE_HALL_SIZE,
            seats: previewGuest.people.map((person) => ({
              personId: person.id,
              tableName: "Стол 5",
            })),
          }
        : previewGuest,
    [previewGuest, showSeating],
  );

  const stepErrors = useMemo(
    () => getEditorStepErrors(inviteState.effectiveInvite),
    [inviteState.effectiveInvite],
  );
  const allErrors = stepErrors.slice(0, 3).flat();

  // Кнопка «Опубликовать» сама показывает результат публикации — предупреждать об
  // уходе со страницы в этот момент не нужно, даже если черновик формально «грязный».
  const shouldWarnBeforeLeave = !isPublishing && inviteState.hasUnsavedChanges;

  const navigation = useEditorNavigation({
    initialIsFullscreenPreview,
    initialStep,
    isPublishing,
    shouldWarnBeforeLeave,
    stepErrors,
  });

  const requiresPayment = !siteId || !initialIsPaid;
  const sitePricing: InviteSitePricing = initialPricing ?? {
    currentPriceRub: Number(getListPromoPricing().amount),
    originalPriceRub: null,
  };

  const promo = usePromoCode({
    isAuthenticated,
    requiresPayment,
    siteId,
    templateId: template.id,
  });

  const checkoutPricing = promo.appliedPromo ?? buildListPricing(sitePricing.currentPriceRub);
  // Robokassa не сформирует чек без адреса, а по бесплатному промокоду чека нет.
  // До входа почта аккаунта неизвестна — там пользователя всё равно ждёт логин.
  const requiresReceiptEmail =
    isAuthenticated &&
    requiresPayment &&
    !accountEmail?.trim() &&
    Number(checkoutPricing.amount) > 0;

  // A switch of «Показывать гостю его стол» not yet confirmed by the server: until
  // then the server's older value must not undo it.
  const pendingShowSeatingRef = useRef(false);
  const draftSite = useDraftSite({
    isAuthenticated,
    isPaid: initialIsPaid,
    onServerSite(server) {
      if (
        !pendingShowSeatingRef.current &&
        (server.showSeating === true) !== (inviteState.effectiveInvite.showSeating === true)
      ) {
        inviteState.updateInvite("showSeating", server.showSeating === true);
      }
    },
    siteId,
  });
  const router = useRouter();
  const isPaidSite = Boolean(siteId && initialIsPaid);
  // The site the guest list belongs to: the paid one, or the unpaid draft.
  const guestsSiteId = isPaidSite ? siteId : draftSite.draftSiteId;

  function redirectToLogin() {
    router.push(buildLoginUrl(getEditorReturnTo(siteId, template.id, "guests")));
  }

  function setShowSeating(showSeating: boolean) {
    inviteState.updateInvite("showSeating", showSeating);

    const unpaidSiteId = draftSite.draftSiteId;

    if (unpaidSiteId) {
      // Best effort: on failure it stays pending and goes with the next draft save.
      pendingShowSeatingRef.current = true;
      void setSeatingVisibility(unpaidSiteId, showSeating)
        .then(() => {
          pendingShowSeatingRef.current = false;
        })
        .catch(() => {});
    }
  }

  /**
   * A past date (the template's sample one) cannot be saved: asks for the real
   * date first. Checked before a new tab opens, so none flashes.
   */
  function canStartGuestList() {
    if (isPaidSite || !isAuthenticated || !isInviteAccessExpired(inviteState.effectiveInvite.date)) {
      return true;
    }

    showEditorError(PAST_DATE_ERROR);
    navigation.openStep(0);
    return false;
  }

  /**
   * Before opening the guest list or seating: an unpaid invitation is saved as a
   * draft first (or sends it the latest edits). A paid site saves on its own.
   * Returns null when the couple must act first. Callers check canStartGuestList.
   */
  async function startGuestList() {
    if (isPaidSite) {
      return siteId;
    }

    if (!isAuthenticated) {
      redirectToLogin();
      return null;
    }

    const result = await draftSite.saveDraftSite({
      invite: inviteState.effectiveInvite,
      palette: inviteState.palette,
      templateId: template.id,
    });

    if ("siteId" in result) {
      // The save carried the editor's seating switch along.
      pendingShowSeatingRef.current = false;
      return result.siteId;
    }

    if (result.status === 401) {
      redirectToLogin();
    } else {
      showEditorError(result.error);
    }

    return null;
  }

  /**
   * An unpaid site edited away from the browser that made it has no autosave:
   * the couple saves it here instead of only by starting a payment.
   */
  const canSaveDraft = Boolean(siteId) && !isPaidSite && inviteState.saveStatus === "manual";

  async function saveDraft() {
    const snapshot = inviteState.editorSnapshot;

    if (canStartGuestList() && (await startGuestList())) {
      inviteState.markSaved(snapshot);
    }
  }

  const publish = usePublishSite({
    allErrors,
    appliedPromo: promo.appliedPromo,
    draftSiteId: draftSite.draftSiteId,
    forgetDraftSite: draftSite.forget,
    effectiveInvite: inviteState.effectiveInvite,
    goToStepWithErrors: navigation.goToStepWithErrors,
    isAuthenticated,
    isPublishing,
    palette: inviteState.palette,
    promoCodeInput: promo.promoCodeInput,
    requiresPayment,
    requiresReceiptEmail,
    setIsPublishing,
    siteId,
    stepErrors,
    template,
  });

  const hasRingControls = template.coverType === "rings";
  const isWideTemplate = isWideTemplateKind(inviteState.templateKind);

  return {
    acceptedPurchaseTerms: publish.acceptedPurchaseTerms,
    activeStep: navigation.activeStep,
    allErrors,
    appliedPromo: promo.appliedPromo,
    applyPromoCode: promo.applyPromoCode,
    canSaveDraft,
    checkoutPricing,
    clearPromoCode: promo.clearPromoCode,
    continueToNextStep: navigation.continueToNextStep,
    coverImage: inviteState.coverImage,
    confirmLeaveEditor: navigation.confirmLeaveEditor,
    customPalette: inviteState.customPalette,
    effectiveInvite: inviteState.effectiveInvite,
    guestsSiteId,
    hasRingControls,
    hasUnsavedChanges: inviteState.hasUnsavedChanges,
    invite: inviteState.invite,
    isAuthenticated,
    isLoadingDraft: inviteState.isLoadingDraft,
    isCreatingGuestList: draftSite.isSaving,
    isApplyingPromo: promo.isApplyingPromo,
    isFullscreenPreview: navigation.isFullscreenPreview,
    isPublishing,
    isTemplateEntryPreview: navigation.isTemplateEntryPreview,
    isWideTemplate,
    openStep: navigation.openStep,
    palette: inviteState.palette,
    paletteMode: inviteState.paletteMode,
    palettes: inviteState.palettes,
    photoError: inviteState.photoError,
    portraitImage: inviteState.portraitImage,
    previewDevice: navigation.previewDevice,
    previewGuest: previewGuestWithSeats,
    promoCodeInput: promo.promoCodeInput,
    promoError: promo.promoError,
    publishError: publish.publishError,
    publishSite: publish.publishSite,
    receiptEmail: publish.receiptEmail,
    requiresPayment,
    requiresReceiptEmail,
    resolvedPaletteId: inviteState.resolvedPaletteId,
    ringColor: inviteState.ringColor,
    saveDraft,
    saveStatus: inviteState.saveStatus,
    setAcceptedPurchaseTerms: publish.setAcceptedPurchaseTerms,
    setIsFullscreenPreview: navigation.setFullscreenPreview,
    setPaletteMode: inviteState.setPaletteMode,
    setPreviewDevice: navigation.setPreviewDevice,
    setPreviewGuest,
    setPromoCodeInput: promo.setPromoCodeInput,
    setReceiptEmail: publish.setReceiptEmail,
    showPurchaseTermsError: publish.showPurchaseTermsError,
    siteId,
    saveLocalDraftNow: inviteState.saveDraftNow,
    setShowSeating,
    sitePricing,
    canStartGuestList,
    startGuestList,
    stepErrors,
    template,
    templateKind: inviteState.templateKind,
    venueImage: inviteState.venueImage,
    visibleValidationStep: navigation.visibleValidationStep,
    visitedSteps: navigation.visitedSteps,
    addDressCodeColor: inviteState.addDressCodeColor,
    addRsvpOption: inviteState.addRsvpOption,
    addRsvpQuestion: inviteState.addRsvpQuestion,
    addScheduleItem: inviteState.addScheduleItem,
    customizeSelectedPalette: inviteState.customizeSelectedPalette,
    removeDressCodeColor: inviteState.removeDressCodeColor,
    removeRsvpOption: inviteState.removeRsvpOption,
    removeRsvpQuestion: inviteState.removeRsvpQuestion,
    removeScheduleItem: inviteState.removeScheduleItem,
    resetImage: inviteState.resetImage,
    selectImageFile: inviteState.selectImageFile,
    selectMusicFile: inviteState.selectMusicFile,
    selectPalette: inviteState.selectPalette,
    updateCustomPalette: inviteState.updateCustomPalette,
    updateDressCodeColor: inviteState.updateDressCodeColor,
    updateInvite: inviteState.updateInvite,
    updateRsvpOption: inviteState.updateRsvpOption,
    updateRsvpQuestion: inviteState.updateRsvpQuestion,
    updateScheduleItem: inviteState.updateScheduleItem,
  };
}

export type InvitationBuilderController = ReturnType<typeof useInvitationBuilder>;
