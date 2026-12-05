"use client";

import { HexColorInput, HexColorPicker } from "react-colorful";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./color-picker.module.css";

type ColorPickerProps = {
  ariaLabel: string;
  /** The row's caption: with it the whole row opens the picker, not only the circle. */
  children?: ReactNode;
  className?: string;
  onChange: (value: string) => void;
  value: string;
};

function normalizeHex(value: string) {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;

  return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toLowerCase() : null;
}

export function ColorPicker({ ariaLabel, children, className, onChange, value }: ColorPickerProps) {
  const dialogId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const normalizedValue = normalizeHex(value) ?? "#000000";

  useEffect(() => {
    if (!isOpen) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div
      className={[styles.root, children ? styles.hasLabel : "", className]
        .filter(Boolean)
        .join(" ")}
      ref={rootRef}
    >
      {children ? (
        <button
          aria-controls={isOpen ? dialogId : undefined}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          className={styles.row}
          onClick={() => setIsOpen((current) => !current)}
          type="button"
        >
          <span
            aria-hidden
            className={styles.trigger}
            style={{ backgroundColor: normalizedValue }}
          />
          {children}
        </button>
      ) : (
        <button
          aria-controls={isOpen ? dialogId : undefined}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          className={styles.trigger}
          onClick={() => setIsOpen((current) => !current)}
          style={{ backgroundColor: normalizedValue }}
          type="button"
        />
      )}
      {isOpen ? (
        <div
          aria-label={ariaLabel}
          className={styles.popover}
          id={dialogId}
          role="dialog"
        >
          <HexColorPicker
            aria-label={ariaLabel}
            className={styles.control}
            color={normalizedValue}
            onChange={onChange}
          />
          <label className={styles.hex}>
            <span style={{ backgroundColor: normalizedValue }} />
            <HexColorInput
              aria-label="HEX-код цвета"
              color={normalizedValue}
              onChange={onChange}
              prefixed
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
