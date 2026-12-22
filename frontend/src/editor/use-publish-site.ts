"use client";

import { receiptEmailSchema } from "@invite/shared";
import type { CreateInviteSitePayload } from "@/lib/invite-site-types";
import { saveInviteSite, startInviteSiteCheckout, submitRobokassaForm } from "@/lib/api/sites";
import type { InviteState } from "@/lib/invite-state";
import type { InviteTemplate } from "@/lib/invite-templates";
import type { InvitePalette } from "@/lib/invite-theme";
import { trackGoal } from "@/lib/analytics";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  buildLoginUrl,
  clearPurchaseTermsBeforeLogin,
  getEditorReturnTo,
  hasPurchaseTermsBeforeLogin,
  rememberPurchaseTermsBeforeLogin,
} from "./lib/editor-auth-redirect";
import { showEditorError } from "./lib/editor-toast";
import type { AppliedPromo } from "./use-promo-code";
import type { getEditorStepErrors } from "./validation";

export const PURCHASE_TERMS_INPUT_ID = "editor-purchase-terms";

type UsePublishSiteArgs = {
  allErrors: string[];
  appliedPromo: AppliedPromo | null;
  /** The unpaid site saved for the guest list: checkout pays for it. */
  draftSiteId: string | null;
  forgetDraftSite: () => void;
  effectiveInvite: InviteState;
  goToStepWithErrors: (index: number) => void;
  isAuthenticated: boolean;
  isPublishing: boolean;
  palette: InvitePalette;
  promoCodeInput: string;
  requiresPayment: boolean;
  requiresReceiptEmail: boolean;
  setIsPublishing: (value: boolean) => void;
  siteId?: string;
  stepErrors: ReturnType<typeof getEditorStepErrors>;
  template: InviteTemplate;
};

export function usePublishSite({
  allErrors,
  appliedPromo,
  draftSiteId,
  effectiveInvite,
  forgetDraftSite,
  goToStepWithErrors,
  isAuthenticated,
  isPublishing,
  palette,
  promoCodeInput,
  requiresPayment,
  requiresReceiptEmail,
  setIsPublishing,
  siteId,
  stepErrors,
  template,
}: UsePublishSiteArgs) {
  const router = useRouter();
  const [acceptedPurchaseTerms, setAcceptedPurchaseTermsState] = useState(false);
  const [showPurchaseTermsError, setShowPurchaseTermsError] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const authGoalTracked = useRef(false);
  const returnTo = getEditorReturnTo(siteId, template.id, "publish");

  function setAcceptedPurchaseTerms(value: boolean) {
    setAcceptedPurchaseTermsState(value);
    if (!value) {
      clearPurchaseTermsBeforeLogin(window.sessionStorage);
    }
    if (value) {
      setShowPurchaseTermsError(false);
    }
  }
  const [receiptEmail, setReceiptEmail] = useState("");

  // Keep the flag through editor remounts until checkout succeeds or the user unchecks consent.
  useEffect(() => {
    const currentPath = window.location.pathname + window.location.search;
    if (
      !isAuthenticated ||
      currentPath !== returnTo ||
      !hasPurchaseTermsBeforeLogin(window.sessionStorage, returnTo)
    ) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after hydration
    setAcceptedPurchaseTermsState(true);
    if (!authGoalTracked.current) {
      authGoalTracked.current = true;
      trackGoal("auth_success");
    }
  }, [isAuthenticated, returnTo]);

  async function publishSite() {
    if (isPublishing) {
      return;
    }

    if (requiresPayment) {
      trackGoal("pay_click");
    }

    if (allErrors.length > 0) {
      const firstInvalidStep = stepErrors.findIndex((errors) => errors.length > 0);
      goToStepWithErrors(firstInvalidStep < 0 ? 0 : firstInvalidStep);
      return;
    }

    // Раньше логина: иначе гость уходит на авторизацию и возвращается к той же неотмеченной галочке.
    if (requiresPayment && !acceptedPurchaseTerms) {
      setShowPurchaseTermsError(true);
      showEditorError("Отметьте согласие с офертой, чтобы перейти к оплате");
      const terms = document.getElementById(PURCHASE_TERMS_INPUT_ID);
      terms?.scrollIntoView({ behavior: "smooth", block: "center" });
      terms?.focus({ preventScroll: true });
      return;
    }

    if (!isAuthenticated) {
      if (requiresPayment) {
        rememberPurchaseTermsBeforeLogin(window.sessionStorage, returnTo);
      }
      router.push(buildLoginUrl(returnTo));
      return;
    }

    if (
      requiresPayment &&
      promoCodeInput.trim() &&
      (!appliedPromo || appliedPromo.promoCode !== promoCodeInput.trim().toUpperCase())
    ) {
      setPublishError("Сначала нажмите «Применить», чтобы активировать промокод.");
      return;
    }

    if (requiresReceiptEmail && !receiptEmailSchema.safeParse(receiptEmail).success) {
      setPublishError("Укажите email — на него придёт чек об оплате.");
      return;
    }

    setIsPublishing(true);
    setPublishError(null);

    const payload: CreateInviteSitePayload = {
      invite: effectiveInvite,
      palette,
      templateId: template.id,
    };

    try {
      if (requiresPayment) {
        trackGoal("checkout_start");
        const { ok, result, status } = await startInviteSiteCheckout(
          payload,
          siteId ?? draftSiteId ?? undefined,
          appliedPromo?.promoCode,
          requiresReceiptEmail ? receiptEmail.trim() : undefined,
        );

        if (status === 401) {
          rememberPurchaseTermsBeforeLogin(window.sessionStorage, returnTo);
          router.push(buildLoginUrl(returnTo));
          return;
        }

        // The draft with the guest list was paid in another tab or deleted meanwhile.
        const isPaidElsewhere = result.code === "already_paid";
        const isDraftGone = status === 403 || status === 404;

        if (!ok && !siteId && draftSiteId && (isPaidElsewhere || isDraftGone)) {
          forgetDraftSite();
          throw new Error(
            isPaidElsewhere
              ? "Это приглашение уже оплачено — оно в «Моих сайтах»."
              : "Черновик со списком гостей удалён. Нажмите ещё раз, чтобы оплатить приглашение.",
          );
        }

        if (!ok) {
          throw new Error(result.error ?? "Не удалось перейти к оплате.");
        }

        if (result.free) {
          clearPurchaseTermsBeforeLogin(window.sessionStorage);
          router.push(result.order?.siteUrl ?? "/dashboard");
          return;
        }

        if (!result.action || !result.fields) {
          throw new Error(result.error ?? "Не удалось перейти к оплате.");
        }

        clearPurchaseTermsBeforeLogin(window.sessionStorage);
        submitRobokassaForm(result.action, result.fields);
        return;
      }

      const { ok, result, status } = await saveInviteSite(payload, siteId);

      if (status === 401) {
        router.push(buildLoginUrl(returnTo));
        return;
      }

      if (!ok || typeof result.url !== "string") {
        throw new Error(
          result.error ??
            (siteId ? "Не удалось сохранить изменения." : "Не удалось создать сайт."),
        );
      }

      router.push("/dashboard");
    } catch (error) {
      if (requiresPayment) {
        trackGoal("checkout_error", {
          message: error instanceof Error ? error.message : "unknown",
        });
      }
      setPublishError(
        error instanceof Error
          ? error.message
          : requiresPayment
            ? "Не удалось перейти к оплате."
            : "Не удалось сохранить изменения.",
      );
    } finally {
      setIsPublishing(false);
    }
  }

  return {
    acceptedPurchaseTerms,
    publishError,
    publishSite,
    receiptEmail,
    setAcceptedPurchaseTerms,
    setReceiptEmail,
    showPurchaseTermsError,
  };
}
