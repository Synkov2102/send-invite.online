"use client";

import { Button } from "@heroui/react";
import { Minimize2, Pencil } from "lucide-react";
import { InviteSiteRenderer } from "@/components/invite-site-renderer";
import { useEditor } from "../../editor-context";
import { PreviewPaletteDock } from "../preview-palette-dock";
import { SampleGuestNotice } from "../sample-guest-notice";
import styles from "./fullscreen-preview.module.css";

export function FullscreenPreview() {
  const {
    effectiveInvite,
    isFullscreenPreview,
    isTemplateEntryPreview,
    isWideTemplate,
    palette,
    previewGuest,
    setIsFullscreenPreview,
    siteId,
    template,
    templateKind,
  } = useEditor();

  if (!isFullscreenPreview) {
    return null;
  }

  const CloseIcon = isTemplateEntryPreview ? Pencil : Minimize2;
  const closeLabel = isTemplateEntryPreview ? "Редактировать" : "Вернуться в редактор";

  return (
    <section
      className={`fullscreen-preview ${styles.scope} editor-preview-scope`}
      aria-label="Полноэкранный предпросмотр"
    >
      <div className="fullscreen-preview__toolbar">
        <SampleGuestNotice compact />
        <PreviewPaletteDock />
        <div className="fullscreen-preview__actions">
          <Button
            aria-label={closeLabel}
            className="fullscreen-preview__action fullscreen-preview__action--close"
            onClick={() => setIsFullscreenPreview(false)}
            type="button"
            variant="primary"
          >
            <CloseIcon aria-hidden size={15} />
            <span>Редактор</span>
          </Button>
        </div>
      </div>
      <div
        className={`fullscreen-preview__page ${
          isWideTemplate ? "fullscreen-preview__page--wide" : "fullscreen-preview__page--alpine"
        }`}
      >
        <InviteSiteRenderer
          asMain={false}
          className={`published-site published-site--${templateKind}`}
          guest={previewGuest ?? undefined}
          invite={effectiveInvite}
          palette={palette}
          siteId={siteId}
          template={template}
        />
      </div>
    </section>
  );
}
