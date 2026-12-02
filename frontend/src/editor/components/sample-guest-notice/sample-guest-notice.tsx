"use client";

import { UserRound } from "lucide-react";
import { useEditor } from "../../editor-context";
import styles from "./sample-guest-notice.module.css";

/** The sample guest shows on every step and full screen: say it is an example, not the list. */
export function SampleGuestNotice({
  compact = false,
}: Readonly<{
  /** One line inside the full-screen toolbar, not a block over the invitation. */
  compact?: boolean;
}>) {
  const { previewGuest, setPreviewGuest } = useEditor();

  if (!previewGuest) {
    return null;
  }

  return (
    <p className={compact ? `${styles.notice} ${styles.compact}` : styles.notice}>
      <UserRound aria-hidden size={14} />
      <span>
        {compact
          ? `Пример гостя «${previewGuest.displayName}» — не ваш список`
          : `Так приглашение видит гость «${previewGuest.displayName}» — это пример, а не ваш список.`}
      </span>
      <button onClick={() => setPreviewGuest(null)} type="button">
        Выключить
      </button>
    </p>
  );
}
