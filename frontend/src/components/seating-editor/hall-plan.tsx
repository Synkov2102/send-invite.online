"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  clampObjectPosition,
  clampObjectSize,
  clampTablePosition,
  clampTableSize,
  getChairSpots,
  getHallObjectLabel,
  getHallOutline,
  getOutlineEdgeLength,
  getTableSize,
  isTableInsideHall,
  placeOutlinePoint,
  type HallPoint,
  snapRotation,
  snapToGrid,
} from "@/lib/hall-layout";
import {
  INVITE_GUEST_LIMITS,
  type InviteHall,
  type InviteHallObject,
  type InviteTable,
} from "@/lib/invite-guest-types";
import styles from "./seating-editor.module.css";

type PlacedTable = InviteTable & { x: number; y: number };
type ItemType = "table" | "object";

type HallPlanProps = {
  activeObjectId: string | null;
  activeTableId: string | null;
  canSeat: boolean;
  /** Corners of the walls can be dragged; tables and landmarks rest meanwhile. */
  editOutline: boolean;
  /** Hall size in metres; every position and size below is in metres too. */
  hall: InviteHall;
  hoverTableId: string | null;
  isReadOnly: boolean;
  objects: InviteHallObject[];
  onChangeHall: (hall: InviteHall) => void;
  onChangeObject: (objectId: string, update: Partial<InviteHallObject>) => void;
  onChangeTable: (tableId: string, update: Partial<InviteTable>) => void;
  onObjectClick: (objectId: string) => void;
  onTableClick: (tableId: string) => void;
  /** Group colour of each seated person, in seat order. */
  seatColorsByTable: Map<string, string[]>;
  seatedByTable: Map<string, string[]>;
  /** Snap moved items to the half-metre grid. */
  snap: boolean;
  /** Tables with positions already filled in. */
  tables: PlacedTable[];
};

type Gesture =
  | {
      id: string;
      kind: "move";
      moved: boolean;
      originX: number;
      originY: number;
      startX: number;
      startY: number;
      type: ItemType;
    }
  | { id: string; kind: "resize" | "rotate"; type: ItemType };

type Draft = { id: string; update: Partial<InviteTable> & Partial<InviteHallObject> };

/** What a gesture needs to know about the item under it, table or landmark. */
type GestureItem = {
  capacity?: number;
  height?: number;
  id: string;
  rotation?: number;
  shape?: InviteTable["shape"];
  size?: number;
  type: ItemType;
  width?: number;
  x: number;
  y: number;
};

const MOVE_THRESHOLD_PX = 4;

/**
 * Percent for inline styles, rounded: the server and the browser print long
 * fractions differently, which breaks hydration.
 */
function pct(value: number) {
  return `${Math.round(value * 100) / 100}%`;
}

/** Ruler step that keeps labels readable for halls from 5 to 100 m. */
function getRulerStep(metres: number) {
  return metres <= 12 ? 1 : metres <= 30 ? 2 : metres <= 60 ? 5 : 10;
}

export function HallPlan({
  activeObjectId,
  activeTableId,
  canSeat,
  editOutline,
  hall,
  hoverTableId,
  isReadOnly,
  objects,
  onChangeHall,
  onChangeObject,
  onChangeTable,
  onObjectClick,
  onTableClick,
  seatColorsByTable,
  seatedByTable,
  snap,
  tables,
}: HallPlanProps) {
  const hallRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);
  // Live change while a gesture runs; saved once on release, not on every move.
  const [draft, setDraft] = useState<Draft | null>(null);
  // Outline being dragged: one corner moves live, saved once on release.
  const [outlineDraft, setOutlineDraft] = useState<HallPoint[] | null>(null);
  const cornerRef = useRef<number | null>(null);
  const outline = outlineDraft ?? getHallOutline(hall);
  const outlinePath = outline.map((point) => `${point.x},${point.y}`).join(" ");
  const toX = (metres: number) => pct((metres / hall.width) * 100);
  const toY = (metres: number) => pct((metres / hall.length) * 100);

  function startGesture(event: PointerEvent<HTMLElement>, gesture: Gesture) {
    if (event.button !== 0) {
      return;
    }

    event.stopPropagation();
    gestureRef.current = gesture;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  /** Keeps a table or landmark inside the hall at its current size and turn. */
  function clampItem(item: GestureItem, x: number, y: number) {
    return item.type === "table"
      ? clampTablePosition(
          hall,
          {
            capacity: item.capacity ?? 1,
            rotation: item.rotation,
            shape: item.shape,
            size: item.size,
          },
          x,
          y,
        )
      : clampObjectPosition(
          hall,
          { height: item.height ?? 1, rotation: item.rotation, width: item.width ?? 1 },
          x,
          y,
        );
  }

  function clampPosition(item: GestureItem, x: number, y: number) {
    const target = snap ? snapToGrid(x, y) : { x, y };

    return clampItem(item, target.x, target.y);
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>, saved: GestureItem) {
    const gesture = gestureRef.current;
    const rect = hallRef.current?.getBoundingClientRect();

    if (!gesture || gesture.id !== saved.id || !rect || isReadOnly) {
      return;
    }

    // The plan keeps the hall's proportions, so one scale fits both axes.
    const metresPerPixel = hall.width / rect.width;
    const current = { ...saved, ...(draft?.id === saved.id ? draft.update : {}) } as GestureItem;
    // Pointer relative to the item's centre, in metres.
    const dx = (event.clientX - (rect.left + current.x / metresPerPixel)) * metresPerPixel;
    const dy = (event.clientY - (rect.top + current.y / metresPerPixel)) * metresPerPixel;
    const angle = ((current.rotation ?? 0) * Math.PI) / 180;
    // The same pointer in the item's own turned frame.
    const alongX = dx * Math.cos(angle) + dy * Math.sin(angle);
    const alongY = -dx * Math.sin(angle) + dy * Math.cos(angle);

    if (gesture.kind === "move") {
      const shiftX = event.clientX - gesture.startX;
      const shiftY = event.clientY - gesture.startY;

      if (!gesture.moved && Math.hypot(shiftX, shiftY) < MOVE_THRESHOLD_PX) {
        return;
      }

      gesture.moved = true;
      setDraft({
        id: saved.id,
        update: clampPosition(
          current,
          gesture.originX + shiftX * metresPerPixel,
          gesture.originY + shiftY * metresPerPixel,
        ),
      });
      return;
    }

    if (gesture.kind === "resize") {
      if (current.type === "table") {
        // Tables change their diameter or length; depth follows the shape.
        const size = clampTableSize(current.shape, 2 * Math.abs(alongX));

        setDraft({
          id: saved.id,
          update: { size, ...clampItem({ ...current, size }, current.x, current.y) },
        });
      } else {
        // Landmarks stretch both ways from the corner handle.
        const size = clampObjectSize(hall, 2 * Math.abs(alongX), 2 * Math.abs(alongY));

        setDraft({
          id: saved.id,
          update: { ...size, ...clampItem({ ...current, ...size }, current.x, current.y) },
        });
      }

      return;
    }

    // The rotate handle sits above the item, so straight up means 0°.
    const rotation = snapRotation((Math.atan2(dy, dx) * 180) / Math.PI + 90);

    setDraft({
      id: saved.id,
      update: { rotation, ...clampItem({ ...current, rotation }, current.x, current.y) },
    });
  }

  function handlePointerUp(item: GestureItem) {
    const gesture = gestureRef.current;

    gestureRef.current = null;

    if (gesture?.kind === "move" && !gesture.moved) {
      if (item.type === "table") {
        onTableClick(item.id);
      } else {
        onObjectClick(item.id);
      }
    } else if (draft?.id === item.id) {
      if (item.type === "table") {
        onChangeTable(item.id, draft.update);
      } else {
        onChangeObject(item.id, draft.update);
      }
    }

    setDraft(null);
  }

  function cancelGesture() {
    gestureRef.current = null;
    setDraft(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>, item: GestureItem) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      if (item.type === "table") {
        onTableClick(item.id);
      } else {
        onObjectClick(item.id);
      }
    }
  }

  function itemEvents(item: GestureItem) {
    return {
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => handleKeyDown(event, item),
      onPointerCancel: cancelGesture,
      onPointerDown: (event: PointerEvent<HTMLElement>) =>
        startGesture(event, {
          id: item.id,
          kind: "move",
          moved: false,
          originX: item.x,
          originY: item.y,
          startX: event.clientX,
          startY: event.clientY,
          type: item.type,
        }),
      onPointerMove: (event: PointerEvent<HTMLElement>) => handlePointerMove(event, item),
      onPointerUp: () => handlePointerUp(item),
      role: "button" as const,
      tabIndex: 0,
    };
  }

  /** Handle events bubble up to the item, which runs the gesture. */
  function renderHandles(item: GestureItem, canRotate: boolean, resizeTitle: string) {
    return (
      <>
        <span
          aria-hidden
          className={item.type === "table" ? styles.resizeHandle : styles.resizeCorner}
          onPointerDown={(event) =>
            startGesture(event, { id: item.id, kind: "resize", type: item.type })
          }
          title={resizeTitle}
        />
        {canRotate ? (
          <span
            aria-hidden
            className={styles.rotateHandle}
            onPointerDown={(event) =>
              startGesture(event, { id: item.id, kind: "rotate", type: item.type })
            }
            title="Потяните, чтобы повернуть"
          />
        ) : null}
      </>
    );
  }

  /** Pointer position on the plan, in metres. */
  function toMetres(clientX: number, clientY: number) {
    const rect = hallRef.current?.getBoundingClientRect();

    if (!rect) {
      return null;
    }

    return {
      x: ((clientX - rect.left) / rect.width) * hall.width,
      y: ((clientY - rect.top) / rect.height) * hall.length,
    };
  }

  function startCornerDrag(event: PointerEvent<HTMLElement>, index: number, points: HallPoint[]) {
    if (event.button !== 0 || isReadOnly) {
      return;
    }

    event.stopPropagation();
    cornerRef.current = index;
    setOutlineDraft(points);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveCorner(event: PointerEvent<HTMLElement>) {
    const index = cornerRef.current;
    const pointer = toMetres(event.clientX, event.clientY);

    if (index === null || !pointer || !outlineDraft) {
      return;
    }

    const count = outlineDraft.length;
    const neighbours = [
      outlineDraft[(index - 1 + count) % count],
      outlineDraft[(index + 1) % count],
    ];
    const next = [...outlineDraft];

    // Shift frees the corner from lining up with its neighbours, for slanted walls.
    next[index] = placeOutlinePoint(hall, pointer, neighbours, !event.shiftKey);
    setOutlineDraft(next);
  }

  function finishCornerDrag() {
    const before = getHallOutline(hall);
    // A tap on a corner without a move changes nothing: no undo step, no save.
    const isMoved =
      outlineDraft?.some(
        (point, index) => point.x !== before[index]?.x || point.y !== before[index]?.y,
      ) ?? false;

    if (cornerRef.current !== null && outlineDraft && isMoved) {
      onChangeHall({ ...hall, outline: outlineDraft });
    }

    cornerRef.current = null;
    setOutlineDraft(null);
  }

  function removeCorner(index: number) {
    if (isReadOnly || outline.length <= 3) {
      return;
    }

    onChangeHall({ ...hall, outline: outline.filter((_, item) => item !== index) });
  }

  const widthStep = getRulerStep(hall.width);
  const lengthStep = getRulerStep(hall.length);

  return (
    <div className={styles.hallWrap}>
      <div
        className={[
          styles.hall,
          snap ? styles.isSnapping : "",
          editOutline ? styles.isEditingOutline : "",
        ]
          .filter(Boolean)
          .join(" ")}
        ref={hallRef}
        style={{
          aspectRatio: `${hall.width} / ${hall.length}`,
          // One grid cell is one metre.
          backgroundSize: `${pct(100 / hall.width)} ${pct(100 / hall.length)}`,
        }}
      >
        <span className={styles.hallLabel} aria-hidden>
          Зал {hall.width} × {hall.length} м
        </span>

        {/* Ruler: metres along the top and the left wall. */}
        {Array.from(
          { length: Math.floor(hall.width / widthStep) },
          (_, index) => (index + 1) * widthStep,
        )
          .filter((metre) => metre < hall.width)
          .map((metre) => (
            <span
              aria-hidden
              className={styles.rulerX}
              key={`x${metre}`}
              style={{ left: toX(metre) }}
            >
              {metre}
            </span>
          ))}
        {Array.from(
          { length: Math.floor(hall.length / lengthStep) },
          (_, index) => (index + 1) * lengthStep,
        )
          .filter((metre) => metre < hall.length)
          .map((metre) => (
            <span
              aria-hidden
              className={styles.rulerY}
              key={`y${metre}`}
              style={{ top: toY(metre) }}
            >
              {metre}
            </span>
          ))}

        {/* Walls: everything outside the outline is hatched as «not the hall». */}
        <svg
          aria-hidden
          className={styles.walls}
          preserveAspectRatio="none"
          viewBox={`0 0 ${hall.width} ${hall.length}`}
        >
          <defs>
            <pattern
              height="0.6"
              id="hall-outside"
              patternTransform="rotate(45)"
              patternUnits="userSpaceOnUse"
              width="0.6"
            >
              <rect fill="var(--product-soft)" height="0.6" width="0.6" />
              <rect fill="rgba(40, 33, 38, 0.1)" height="0.6" width="0.12" />
            </pattern>
          </defs>
          <path
            d={`M0,0 H${hall.width} V${hall.length} H0 Z M${outlinePath.replaceAll(" ", " L")} Z`}
            fill="url(#hall-outside)"
            fillRule="evenodd"
          />
          <polygon
            className={styles.wallLine}
            fill="none"
            points={outlinePath}
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Landmarks first, so tables stay on top of a dance floor or stage. */}
        {objects.map((saved) => {
          const object = { ...saved, ...(draft?.id === saved.id ? draft.update : {}) };
          const rotation = object.rotation ?? 0;
          const isActive = activeObjectId === object.id;
          const label = getHallObjectLabel(object);

          return (
            <div
              aria-label={label}
              aria-pressed={isActive}
              className={[
                styles.hallObject,
                styles[`object_${object.kind}`],
                isActive ? styles.isActiveTable : "",
                draft?.id === object.id ? styles.isDragging : "",
              ]
                .filter(Boolean)
                .join(" ")}
              key={object.id}
              style={{
                height: toY(object.height),
                left: toX(object.x),
                top: toY(object.y),
                transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                width: toX(object.width),
              }}
              title={`${label}: ${object.width} × ${object.height} м`}
              {...itemEvents({ ...saved, type: "object" })}
            >
              <span className={styles.hallTableLabel} style={{ rotate: `${-rotation}deg` }}>
                <strong>{label}</strong>
              </span>
              {isActive && !isReadOnly
                ? renderHandles(
                    { ...object, type: "object" },
                    true,
                    "Потяните, чтобы изменить размер",
                  )
                : null}
            </div>
          );
        })}

        {tables.map((saved) => {
          const table = { ...saved, ...(draft?.id === saved.id ? draft.update : {}) };
          const isOutside = !isTableInsideHall({ ...hall, outline }, table);
          const size = getTableSize(table);
          const seatColors = seatColorsByTable.get(table.id) ?? [];
          const rotation = table.rotation ?? 0;
          const seated = seatedByTable.get(table.id) ?? [];
          const isOver = seated.length > table.capacity;
          const isActive = activeTableId === table.id;

          return (
            <div
              aria-label={`${table.name}: ${seated.length} из ${table.capacity}${
                seated.length ? ` — ${seated.join(", ")}` : ""
              }`}
              aria-pressed={isActive}
              className={[
                styles.hallTable,
                table.shape === "rect"
                  ? styles.isRect
                  : table.shape === "square"
                    ? styles.isSquare
                    : styles.isRound,
                hoverTableId === table.id ? styles.isDropTarget : "",
                isActive ? styles.isActiveTable : "",
                canSeat ? styles.canSeat : "",
                isOver ? styles.isOver : "",
                isOutside ? styles.isOutside : "",
                draft?.id === table.id ? styles.isDragging : "",
              ]
                .filter(Boolean)
                .join(" ")}
              data-table-id={table.id}
              key={table.id}
              style={{
                height: toY(size.depth),
                left: toX(table.x),
                top: toY(table.y),
                transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                width: toX(size.width),
              }}
              title={
                isOutside
                  ? "Стол за стеной зала — передвиньте его внутрь"
                  : seated.length
                    ? seated.join(", ")
                    : "Пока никого"
              }
              {...itemEvents({ ...saved, type: "table" })}
            >
              {/* Text stays level whatever way the table is turned. */}
              <span className={styles.hallTableLabel} style={{ rotate: `${-rotation}deg` }}>
                <strong>{table.name}</strong>
                <small>
                  {seated.length}/{table.capacity}
                </small>
              </span>

              {getChairSpots(table, size.width, size.depth).spots.map((spot, seat) => (
                <span
                  aria-hidden
                  className={`${styles.seatDot} ${seatColors[seat] ? styles.isTaken : ""}`}
                  key={seat}
                  style={{
                    background: seatColors[seat],
                    left: pct(50 + (spot.x / size.width) * 100),
                    top: pct(50 + (spot.z / size.depth) * 100),
                  }}
                />
              ))}

              {isActive && !isReadOnly
                ? renderHandles(
                    { ...table, type: "table" },
                    table.shape !== "round" && table.shape !== undefined,
                    "Потяните, чтобы изменить размер стола",
                  )
                : null}
            </div>
          );
        })}

        {editOutline ? (
          <div
            className={styles.outlineEditor}
            onPointerCancel={finishCornerDrag}
            onPointerMove={moveCorner}
            onPointerUp={finishCornerDrag}
          >
            {outline.map((point, index) => {
              const next = outline[(index + 1) % outline.length];
              const middle = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };

              return (
                <span key={index}>
                  <span
                    aria-hidden
                    className={styles.edgeLength}
                    style={{ left: toX(middle.x), top: toY(middle.y) }}
                  >
                    {getOutlineEdgeLength(point, next)} м
                  </span>
                  {/* Pulling a wall's middle adds a corner there. */}
                  <button
                    aria-label="Добавить угол на этой стене"
                    className={styles.edgeHandle}
                    disabled={isReadOnly || outline.length >= INVITE_GUEST_LIMITS.hallOutlinePoints}
                    onPointerDown={(event) =>
                      startCornerDrag(event, index + 1, [
                        ...outline.slice(0, index + 1),
                        placeOutlinePoint(hall, middle, [], false),
                        ...outline.slice(index + 1),
                      ])
                    }
                    style={{ left: toX(middle.x), top: toY(middle.y) }}
                    title="Потяните, чтобы добавить угол"
                    type="button"
                  >
                    +
                  </button>
                  <button
                    aria-label={`Угол ${index + 1}: ${point.x} × ${point.y} м`}
                    className={styles.cornerHandle}
                    disabled={isReadOnly}
                    onDoubleClick={() => removeCorner(index)}
                    onPointerDown={(event) => startCornerDrag(event, index, outline)}
                    style={{ left: toX(point.x), top: toY(point.y) }}
                    title="Тяните угол. Двойной клик — убрать его"
                    type="button"
                  />
                </span>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
