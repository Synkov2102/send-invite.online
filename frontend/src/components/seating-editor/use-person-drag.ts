"use client";

import { useRef, useState, type MouseEvent, type PointerEvent } from "react";

type DragState = {
  personIds: string[];
  started: boolean;
  startX: number;
  startY: number;
};

export type PersonDragGhost = {
  count: number;
  label: string;
  x: number;
  y: number;
};

const DRAG_THRESHOLD_PX = 6;

/** Drop targets mark themselves with `data-table-id`, in the list and on the hall plan. */
function findTableId(x: number, y: number) {
  return (
    document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-table-id]")?.dataset.tableId ??
    null
  );
}

/**
 * Pointer-based drag of guests onto tables: works with mouse and touch alike.
 * A short press stays a click (select), a move past the threshold becomes a drag.
 */
export function usePersonDrag(onDrop: (personIds: string[], tableId: string) => void) {
  const [ghost, setGhost] = useState<PersonDragGhost | null>(null);
  const [hoverTableId, setHoverTableId] = useState<string | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  function reset() {
    dragRef.current = null;
    setGhost(null);
    setHoverTableId(null);
  }

  function bind(personIds: string[], label: string) {
    return {
      onClickCapture(event: MouseEvent<HTMLElement>) {
        // The click that ends a drag must not also toggle the selection.
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      },
      onPointerCancel: reset,
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button !== 0) {
          return;
        }

        // A drag that ended outside its own button never got its click; start clean.
        suppressClickRef.current = false;
        dragRef.current = {
          personIds,
          started: false,
          startX: event.clientX,
          startY: event.clientY,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const drag = dragRef.current;

        if (!drag) {
          return;
        }

        if (
          !drag.started &&
          Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD_PX
        ) {
          return;
        }

        drag.started = true;
        setGhost({ count: drag.personIds.length, label, x: event.clientX, y: event.clientY });
        setHoverTableId(findTableId(event.clientX, event.clientY));
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        const drag = dragRef.current;

        if (!drag?.started) {
          dragRef.current = null;
          return;
        }

        suppressClickRef.current = true;
        reset();

        const tableId = findTableId(event.clientX, event.clientY);

        if (tableId) {
          onDrop(drag.personIds, tableId);
        }
      },
    };
  }

  return { bind, ghost, hoverTableId };
}
