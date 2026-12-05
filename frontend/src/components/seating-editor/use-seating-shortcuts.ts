import { useEffect } from "react";

/** Arrow keys move the picked item by 10 cm, with Shift by half a metre. */
const NUDGE = 0.1;
const NUDGE_FAST = 0.5;

/** Actions on the picked table or landmark. */
export type PickedItemActions = {
  duplicate: () => void;
  /** Absent for a table not yet placed on the plan. */
  nudge?: (dx: number, dy: number) => void;
  remove: () => void;
  rotate: (degrees: number) => void;
};

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))
  );
}

/**
 * Editor keys: Ctrl Z / Ctrl Shift Z / Ctrl Y, Esc, +/−, and for the picked
 * item Ctrl D, Delete, R / Shift R and the arrows. Ignored while typing.
 */
export function useSeatingShortcuts({
  isReadOnly,
  onEscape,
  onRedo,
  onUndo,
  onZoom,
  picked,
}: {
  isReadOnly: boolean;
  onEscape: () => void;
  onRedo: () => void;
  onUndo: () => void;
  onZoom: (step: number) => void;
  picked: PickedItemActions | null;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const isMod = event.ctrlKey || event.metaKey;
      // The physical key, not the letter: on the Russian layout Z types «я».
      const key = event.code.startsWith("Key") ? event.code.slice(3).toLowerCase() : "";

      if (isTypingTarget(event.target) || isReadOnly) {
        return;
      }

      if (isMod && key === "z") {
        event.preventDefault();

        if (event.shiftKey) {
          onRedo();
        } else {
          onUndo();
        }

        return;
      }

      if (isMod && key === "y") {
        event.preventDefault();
        onRedo();
        return;
      }

      if (event.key === "Escape") {
        onEscape();
        return;
      }

      if (!isMod && (event.key === "+" || event.key === "=")) {
        onZoom(1);
        return;
      }

      if (!isMod && event.key === "-") {
        onZoom(-1);
        return;
      }

      if (!picked) {
        return;
      }

      if (isMod && key === "d") {
        event.preventDefault();
        picked.duplicate();
      } else if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        picked.remove();
      } else if (!isMod && key === "r") {
        picked.rotate(event.shiftKey ? -15 : 15);
      } else if (event.key.startsWith("Arrow") && picked.nudge) {
        event.preventDefault();

        const step = event.shiftKey ? NUDGE_FAST : NUDGE;

        picked.nudge(
          event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0,
          event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0,
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  });
}
