import { useEffect, useEffectEvent, type RefObject } from "react";

/**
 * Closes a pop-up menu on a tap or click outside it. Blur alone is not enough:
 * Safari on iPhone does not focus buttons on tap, so they never lose focus.
 */
export function useDismiss(
  ref: RefObject<HTMLElement | null>,
  isOpen: boolean,
  onDismiss: () => void,
) {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) {
        dismiss();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen, ref]);
}
