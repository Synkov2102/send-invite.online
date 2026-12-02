import type { HallCamera } from "./hall-3d-camera";

/**
 * The mouse drags the hall; a finger drags it sideways, two fingers pinch and
 * pan it. The canvas has `touch-action: pan-y`: an up-or-down swipe stays the
 * page's scroll (the browser then sends pointercancel and the drag stops). A
 * trackpad pinch arrives as ctrl+wheel. Calls `onChange` after every move;
 * returns the unbind function.
 */
export function bindHallGestures(element: HTMLElement, camera: HallCamera, onChange: () => void) {
  const touches = new Map<number, { x: number; y: number }>();
  let pinch: { distance: number; x: number; y: number } | null = null;

  const startPinch = () => {
    pinch = touches.size === 2 ? readPinch() : null;
  };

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
    // Only the main mouse button drags; a third finger is ignored.
    if ((event.pointerType === "mouse" && event.button !== 0) || touches.size === 2) {
      return;
    }

    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    startPinch();
    // Fingers that slide off the card still count until they lift.
    element.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!touches.has(event.pointerId)) {
      return;
    }

    const previous = touches.get(event.pointerId)!;

    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (touches.size === 1) {
      const rect = element.getBoundingClientRect();

      camera.pinch(
        event.clientX - previous.x,
        event.clientY - previous.y,
        1,
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
      onChange();
      return;
    }

    if (!pinch) {
      return;
    }

    const next = readPinch();

    camera.pinch(next.x - pinch.x, next.y - pinch.y, next.distance / pinch.distance, next.x, next.y);
    pinch = next;
    onChange();
  };

  const onPointerUp = (event: PointerEvent) => {
    touches.delete(event.pointerId);
    // Lifting one of two fingers goes on as a one-finger drag from where it is.
    startPinch();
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
