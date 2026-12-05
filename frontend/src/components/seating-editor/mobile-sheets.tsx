import { SlidersHorizontal, Users, X } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./seating-editor.module.css";

export type SheetName = "guests" | "panel";

/**
 * A side column on desktop; on a phone the same block slides up from the
 * bottom over the hall (styles switch at 960 px).
 */
export function BottomSheet({
  children,
  footer,
  hasClose = true,
  isOpen,
  name,
  onClose,
  title,
}: Readonly<{
  children: ReactNode;
  footer?: ReactNode;
  /** Off when the content brings its own close button. */
  hasClose?: boolean;
  isOpen: boolean;
  name: SheetName;
  onClose: () => void;
  title?: string;
}>) {
  return (
    <div className={styles.sheet} data-open={isOpen} data-sheet={name}>
      <div className={styles.sheetHead}>
        <span aria-hidden className={styles.sheetGrip} />
        {title ? <strong>{title}</strong> : <span />}
        {hasClose ? (
          <button
            aria-label="Закрыть"
            className={styles.iconButton}
            onClick={onClose}
            type="button"
          >
            <X aria-hidden size={16} />
          </button>
        ) : null}
      </div>
      {children}
      {footer ? <div className={styles.sheetFooter}>{footer}</div> : null}
    </div>
  );
}

/** Phones only: the hall gets the screen, these buttons open the sheets. */
export function MobileBar({
  onClose,
  onOpen,
  openSheet,
  panelLabel,
  unseatedCount,
}: Readonly<{
  onClose: () => void;
  onOpen: (sheet: SheetName) => void;
  openSheet: SheetName | null;
  panelLabel: string;
  unseatedCount: number;
}>) {
  return (
    <>
      <button
        aria-label="Закрыть"
        className={styles.sheetBackdrop}
        data-open={openSheet !== null}
        onClick={onClose}
        tabIndex={-1}
        type="button"
      />
      <nav className={styles.mobileBar} aria-label="Панели">
        <button onClick={() => onOpen("guests")} type="button">
          <Users aria-hidden size={16} />
          Гости
          {unseatedCount > 0 ? <b>{unseatedCount}</b> : null}
        </button>
        <button onClick={() => onOpen("panel")} type="button">
          <SlidersHorizontal aria-hidden size={16} />
          {panelLabel}
        </button>
      </nav>
    </>
  );
}
