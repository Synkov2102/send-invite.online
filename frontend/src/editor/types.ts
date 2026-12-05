import type { InviteSitePricing } from "@/lib/commerce";
import type { InviteTemplate } from "@/lib/invite-templates";
import type { InviteState } from "@/lib/invite-state";
import type { InvitePalette } from "@/lib/invite-theme";

export type { InviteState };
export type { InviteVars } from "@/lib/invite-theme";

export type InvitationBuilderProps = {
  /** Почта аккаунта; у Yandex ID её может не быть — тогда её спрашивает форма оплаты. */
  accountEmail?: string | null;
  initialInvite?: InviteState;
  initialIsFullscreenPreview?: boolean;
  initialIsPaid?: boolean;
  initialPalette?: InvitePalette;
  initialPaletteId?: string;
  initialPricing?: InviteSitePricing;
  initialStep?: number;
  isAuthenticated: boolean;
  siteId?: string;
  template: InviteTemplate;
};

/** "manual": a saved site changes only on «Сохранить изменения»; drafts save themselves. */
export type SaveStatus = "error" | "manual" | "saved" | "saving";
