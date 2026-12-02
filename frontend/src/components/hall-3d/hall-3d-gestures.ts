import type { HallCamera } from "./hall-3d-camera";

/**
 * Two fingers pinch and pan the hall; one finger is left to the page so it still
 * scrolls (the canvas has `touch-action: pan-y`). A trackpad pinch arrives as
 * ctrl+wheel. Calls `onChange` after every move; returns the unbind function.
 */
export function bindHallGestures(element: HTMLElement, camera: HallCamera, onChange: () => void) {
  const touches = new Map<number, { x: number; y: number }>();
  let pinch: { distance: number; x: number; y: number } | null = null;

  const readPinch = () => {
    const [a, b] = [...touches.values()];
    const rect = element.getBoundingClientRect();

    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      x: (a.x + b.x) / 2 - rect.left,
      y: (a.y + b.y) / 2 - rect.top,
    };
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== "touch") {
      return;
    }

    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pinch = touches.size === 2 ? readPinch() : null;
    // Fingers that slide off the card still count until they lift.
    element.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!touches.has(event.pointerId)) {
      return;
    }

    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (touches.size !== 2 || !pinch) {
      return;
    }

    const next = readPinch();

    camera.pinch(next.x - pinch.x, next.y - pinch.y, next.distance / pinch.distance, next.x, next.y);
    pinch = next;
    onChange();
  };

  const onPointerUp = (event: PointerEvent) => {
    touches.delete(event.pointerId);
    pinch = touches.size === 2 ? readPinch() : null;
  };

  const onWheel = (event: WheelEvent) => {
    // A plain wheel keeps scrolling the page.
    if (!event.ctrlKey) {
      return;
    }

    event.preventDefault();

    const rect = element.getBoundingClientRect();

    camera.zoomAt(Math.exp(-event.deltaY * 0.01), event.clientX - rect.left, event.clientY - rect.top);
    onChange();
  };

  element.addEventListener("pointerdown", onPointerDown);
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerup", onPointerUp);
  element.addEventListener("pointercancel", onPointerUp);
  element.addEventListener("wheel", onWheel, { passive: false });

  return () => {
    element.removeEventListener("pointerdown", onPointerDown);
    element.removeEventListener("pointermove", onPointerMove);
    element.removeEventListener("pointerup", onPointerUp);
    element.removeEventListener("pointercancel", onPointerUp);
    element.removeEventListener("wheel", onWheel);
  };
}
