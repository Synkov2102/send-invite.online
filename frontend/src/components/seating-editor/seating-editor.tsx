"use client";

import { Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { setSeatingVisibility } from "@/lib/api/guests";
import {
  clampObjectPosition,
  clampTablePosition,
  getHallObjectLabel,
  hasHallPosition,
  withHallPositions,
} from "@/lib/hall-layout";
import type { InviteSeating, InviteTable, ManagedInviteGuest } from "@/lib/invite-guest-types";
import { EditorToolbar, ZOOM_LEVELS } from "./editor-toolbar";
import { EditorTopBar } from "./editor-top-bar";
import { GuestPanel } from "./guest-panel";
import { HallPlan } from "./hall-plan";
import { BottomSheet, MobileBar, type SheetName } from "./mobile-sheets";
import { PrintSheet } from "./print-sheet";
import { getGroupColors, toPeople, type PlannerPerson } from "./seating-people";
import styles from "./seating-editor.module.css";
import { HallSummary, ObjectInspector, TableInspector } from "./table-inspector";
import { usePersonDrag } from "./use-person-drag";
import { useSeatingAutosave } from "./use-seating-autosave";
import { useSeatingPlan } from "./use-seating-plan";
import { useSeatingShortcuts, type PickedItemActions } from "./use-seating-shortcuts";

// three.js loads only when the owner switches to 3D.
const Hall3D = dynamic(() => import("@/components/hall-3d"), { ssr: false });

type PlacedTable = InviteTable & { x: number; y: number };

type SeatingEditorProps = {
  couple: string;
  guests: ManagedInviteGuest[];
  initialSeating: InviteSeating;
  initialShowSeating: boolean;
  isReadOnly: boolean;
  siteId: string;
};

const SNAP_STORAGE_KEY = "seating-editor:snap";

/**
 * Full-screen seating planner: guests on the left, the hall in the middle, the
 * picked table or landmark on the right (bottom sheets on a phone). Plan edits
 * live in `useSeatingPlan`, saving in `useSeatingAutosave`; this file wires
 * them to the selection and the panels.
 */
export default function SeatingEditor({
  couple,
  guests,
  initialSeating,
  initialShowSeating,
  isReadOnly,
  siteId,
}: SeatingEditorProps) {
  const editor = useSeatingPlan(initialSeating, isReadOnly);
  const { plan } = editor;
  const { error, reportError, status } = useSeatingAutosave(
    siteId,
    initialSeating.version,
    plan,
    editor.revision,
  );
  const [selected, setSelected] = useState<string[]>([]);
  // One table or one landmark is picked at a time.
  const [pickedItem, setPickedItem] = useState<{ id: string; kind: "object" | "table" } | null>(
    null,
  );
  const activeTableId = pickedItem?.kind === "table" ? pickedItem.id : null;
  const activeObjectId = pickedItem?.kind === "object" ? pickedItem.id : null;
  const [zoom, setZoom] = useState(1);
  const [editOutline, setEditOutline] = useState(false);
  // Phones: guests and settings slide up as bottom sheets over the hall.
  const [sheet, setSheet] = useState<SheetName | null>(null);
  // Per-viewer convenience only, so local storage is enough.
  const [snap, setSnap] = useState(() => {
    try {
      return window.localStorage.getItem(SNAP_STORAGE_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const [view, setView] = useState<"2d" | "3d">("2d");
  const [showSeating, setShowSeating] = useState(initialShowSeating);

  const people = useMemo(() => toPeople(guests), [guests]);
  const colorOf = useMemo(() => getGroupColors(guests), [guests]);
  const tableById = new Map(plan.tables.map((table) => [table.id, table]));
  const tableOf = (personId: string) =>
    tableById.get(plan.assignments[personId] ?? "")?.name ?? null;
  const seatedPeopleByTable = new Map<string, PlannerPerson[]>(
    plan.tables.map((table) => [table.id, []]),
  );

  for (const person of people) {
    seatedPeopleByTable.get(plan.assignments[person.id] ?? "")?.push(person);
  }

  const seatedCount = [...seatedPeopleByTable.values()].reduce(
    (total, seated) => total + seated.length,
    0,
  );
  const seatCount = plan.tables.reduce((total, table) => total + table.capacity, 0);
  const hall = plan.hall;
  const placedTables: PlacedTable[] = withHallPositions(hall, plan.tables);
  const activeTable = activeTableId ? (tableById.get(activeTableId) ?? null) : null;
  const activeObject = plan.objects.find((object) => object.id === activeObjectId) ?? null;
  const canSeat = selected.length > 0 && !isReadOnly;
  const colorOfPerson = (person: PlannerPerson) => colorOf(person.group);

  function selectTable(tableId: string | null) {
    setPickedItem(tableId ? { id: tableId, kind: "table" } : null);
  }

  function selectObject(objectId: string | null) {
    setPickedItem(objectId ? { id: objectId, kind: "object" } : null);
  }

  function seat(personIds: string[], tableId: string) {
    editor.seat(personIds, tableId);
    setSelected((current) => current.filter((id) => !personIds.includes(id)));
  }

  /** With guests picked a click seats them there; otherwise it picks the table or lets go. */
  function handleTableClick(tableId: string) {
    if (canSeat) {
      seat(selected, tableId);
    }

    // Phones: the table's settings live in a sheet; open it, or a tap seems to do nothing.
    if (!canSeat && window.matchMedia("(max-width: 960px)").matches) {
      selectTable(tableId);
      setSheet("panel");
      return;
    }

    selectTable(canSeat || activeTableId !== tableId ? tableId : null);
  }

  function removeTable(table: InviteTable) {
    if (editor.removeTable(table)) {
      setPickedItem(null);
    }
  }

  function changeZoom(step: number) {
    setZoom((current) => {
      const index = ZOOM_LEVELS.indexOf(current) + step;

      return ZOOM_LEVELS[Math.min(Math.max(index, 0), ZOOM_LEVELS.length - 1)];
    });
  }

  function toggleSnap() {
    setSnap((current) => {
      try {
        window.localStorage.setItem(SNAP_STORAGE_KEY, current ? "off" : "on");
      } catch {
        // Private mode: the toggle still works for this visit.
      }

      return !current;
    });
  }

  function toggleSelected(personIds: string[]) {
    setSelected((current) =>
      personIds.every((id) => current.includes(id))
        ? current.filter((id) => !personIds.includes(id))
        : [...new Set([...current, ...personIds])],
    );
  }

  async function toggleShowSeating() {
    const next = !showSeating;

    setShowSeating(next);

    try {
      await setSeatingVisibility(siteId, next);
    } catch (toggleError) {
      setShowSeating(!next);
      reportError(
        toggleError instanceof Error ? toggleError.message : "Не удалось изменить настройку.",
      );
    }
  }

  const drag = usePersonDrag((personIds, tableId) => {
    if (!isReadOnly) {
      seat(personIds, tableId);
    }
  });

  const picked: PickedItemActions | null = activeObject
    ? {
        duplicate: () => selectObject(editor.duplicateObject(activeObject) ?? activeObject.id),
        nudge: (dx, dy) =>
          editor.updateObject(
            activeObject.id,
            clampObjectPosition(hall, activeObject, activeObject.x + dx, activeObject.y + dy),
            `move:${activeObject.id}`,
          ),
        remove: () => {
          editor.removeObject(activeObject);
          setPickedItem(null);
        },
        rotate: (degrees) => editor.rotateObject(activeObject, degrees),
      }
    : activeTable
      ? {
          duplicate: () => selectTable(editor.duplicateTable(activeTable) ?? activeTable.id),
          nudge: hasHallPosition(activeTable)
            ? (dx, dy) =>
                editor.updateTable(
                  activeTable.id,
                  clampTablePosition(
                    hall,
                    activeTable,
                    (activeTable.x as number) + dx,
                    (activeTable.y as number) + dy,
                  ),
                  `move:${activeTable.id}`,
                )
            : undefined,
          remove: () => removeTable(activeTable),
          rotate: (degrees) => editor.rotateTable(activeTable, degrees),
        }
      : null;

  useSeatingShortcuts({
    isReadOnly,
    onEscape: () => {
      setSheet(null);
      setSelected([]);
      selectTable(null);
      setEditOutline(false);
    },
    onRedo: editor.redo,
    onUndo: editor.undo,
    onZoom: changeZoom,
    picked,
  });

  const seatedOfActive = (activeTable ? (seatedPeopleByTable.get(activeTable.id) ?? []) : []).map(
    (person) => ({ ...person, color: colorOfPerson(person) }),
  );

  return (
    <div className={styles.root}>
      <EditorTopBar
        couple={couple}
        error={error}
        isReadOnly={isReadOnly}
        onToggleShowSeating={() => void toggleShowSeating()}
        peopleCount={people.length}
        seatedCount={seatedCount}
        showSeating={showSeating}
        siteId={siteId}
        status={status}
      />

      <div className={styles.workspace}>
        <BottomSheet
          footer={
            // On a phone the sheet covers the hall: pick guests, then go tap a table.
            selected.length > 0 ? (
              <button className={styles.primary} onClick={() => setSheet(null)} type="button">
                Выбрать стол на схеме ({selected.length})
              </button>
            ) : null
          }
          isOpen={sheet === "guests"}
          name="guests"
          onClose={() => setSheet(null)}
          title="Гости"
        >
          <GuestPanel
            bindDrag={drag.bind}
            colorOf={colorOf}
            guests={guests}
            isReadOnly={isReadOnly}
            onToggle={toggleSelected}
            people={people}
            selected={selected}
            tableOf={tableOf}
          />
        </BottomSheet>

        <main className={styles.stage}>
          <EditorToolbar
            canRedo={editor.canRedo}
            canUndo={editor.canUndo}
            isReadOnly={isReadOnly}
            objectCount={plan.objects.length}
            onAddCoupleTable={() => selectTable(editor.addCoupleTable())}
            onAddObject={(kind) => selectObject(editor.addObject(kind))}
            onAddTable={(shape) => selectTable(editor.addTable(shape))}
            onChangeView={setView}
            onClearSelection={() => setSelected([])}
            onRedo={editor.redo}
            onSetZoom={setZoom}
            onToggleSnap={toggleSnap}
            onUndo={editor.undo}
            onZoom={changeZoom}
            selectedCount={selected.length}
            snap={snap}
            tableCount={plan.tables.length}
            view={view}
            zoom={zoom}
          />

          <div className={styles.canvas}>
            <div
              className={styles.canvasInner}
              // Zoom widens the hall past the window; the canvas scrolls.
              style={
                view === "2d"
                  ? {
                      width: `calc(min(100%, (100dvh - 190px) * ${hall.width / hall.length}) * ${zoom})`,
                    }
                  : undefined
              }
            >
              {plan.tables.length === 0 && plan.objects.length === 0 ? (
                <div className={styles.emptyHall}>
                  <h2>Расставьте столы</h2>
                  <p>
                    Добавьте первый стол, затем рассадите гостей: перетащите их на стол или отметьте
                    в списке и нажмите на стол.
                  </p>
                  {isReadOnly ? null : (
                    <button
                      className={styles.primary}
                      onClick={() => selectTable(editor.addTable("round"))}
                      type="button"
                    >
                      <Plus aria-hidden size={15} />
                      Круглый стол
                    </button>
                  )}
                </div>
              ) : view === "3d" ? (
                <Hall3D
                  ariaLabel="Зал в 3D"
                  hall={hall}
                  objects={plan.objects.map((object) => ({
                    ...object,
                    isHighlighted: object.id === activeObjectId,
                    label: getHallObjectLabel(object),
                  }))}
                  tables={placedTables.map((table) => ({
                    ...table,
                    isHighlighted: table.id === activeTableId,
                    label: `${table.name} · ${seatedPeopleByTable.get(table.id)?.length ?? 0}/${table.capacity}`,
                  }))}
                />
              ) : (
                <HallPlan
                  activeObjectId={activeObjectId}
                  activeTableId={activeTableId}
                  editOutline={editOutline}
                  hall={hall}
                  canSeat={canSeat}
                  hoverTableId={drag.hoverTableId}
                  isReadOnly={isReadOnly}
                  objects={plan.objects}
                  onChangeHall={editor.changeHall}
                  onChangeObject={(objectId, update) => editor.updateObject(objectId, update)}
                  onChangeTable={(tableId, update) => editor.updateTable(tableId, update)}
                  onObjectClick={(objectId) => {
                    // Phones: open its settings sheet, as for a table.
                    if (window.matchMedia("(max-width: 960px)").matches) {
                      selectObject(objectId);
                      setSheet("panel");
                      return;
                    }

                    selectObject(activeObjectId === objectId ? null : objectId);
                  }}
                  onTableClick={handleTableClick}
                  seatColorsByTable={
                    new Map(
                      plan.tables.map((table) => [
                        table.id,
                        (seatedPeopleByTable.get(table.id) ?? []).map(colorOfPerson),
                      ]),
                    )
                  }
                  seatedByTable={
                    new Map(
                      plan.tables.map((table) => [
                        table.id,
                        (seatedPeopleByTable.get(table.id) ?? []).map((person) => person.label),
                      ]),
                    )
                  }
                  snap={snap}
                  tables={placedTables}
                />
              )}
            </div>
          </div>
        </main>

        <BottomSheet
          // The table and object inspectors carry their own title and close button.
          hasClose={!activeObject && !activeTable}
          isOpen={sheet === "panel"}
          name="panel"
          onClose={() => setSheet(null)}
        >
          {activeObject ? (
            <ObjectInspector
              isReadOnly={isReadOnly}
              object={activeObject}
              onClose={() => {
                setPickedItem(null);
                setSheet(null);
              }}
              onDuplicate={
                editor.canAddObject ? () => selectObject(editor.duplicateObject(activeObject)) : undefined
              }
              onRemove={() => {
                editor.removeObject(activeObject);
                setPickedItem(null);
              }}
              onRotate={(degrees) => editor.rotateObject(activeObject, degrees)}
              onUpdate={(update, key) => editor.updateObject(activeObject.id, update, key)}
            />
          ) : activeTable ? (
            <TableInspector
              isReadOnly={isReadOnly}
              onChangeShape={(shape) =>
                // Length means a different thing per shape: a new shape starts at its seat size.
                editor.updateTableInHall(activeTable, { shape, size: undefined })
              }
              onClose={() => {
                selectTable(null);
                setSheet(null);
              }}
              onDuplicate={
                editor.canAddTable ? () => selectTable(editor.duplicateTable(activeTable)) : undefined
              }
              onRemove={() => removeTable(activeTable)}
              onResetLength={() => editor.updateTableInHall(activeTable, { size: undefined })}
              onRotate={(degrees) => editor.rotateTable(activeTable, degrees)}
              onUnseat={editor.unseat}
              onUpdate={(update, key) => editor.updateTableInHall(activeTable, update, key)}
              seated={seatedOfActive}
              table={activeTable}
            />
          ) : (
            <HallSummary
              hall={hall}
              isReadOnly={isReadOnly}
              onChangeHall={editor.changeHall}
              isEditingOutline={editOutline}
              onSelectTable={selectTable}
              onToggleEditOutline={() => {
                setEditOutline((current) => !current);
                setView("2d");
                selectTable(null);
              }}
              overfull={plan.tables.filter(
                (table) => (seatedPeopleByTable.get(table.id)?.length ?? 0) > table.capacity,
              )}
              seatCount={seatCount}
              seatedCount={seatedCount}
              tableCount={plan.tables.length}
              totalPeople={people.length}
            />
          )}
        </BottomSheet>
      </div>

      <MobileBar
        onClose={() => setSheet(null)}
        onOpen={setSheet}
        openSheet={sheet}
        panelLabel={
          activeObject
            ? getHallObjectLabel(activeObject)
            : activeTable
              ? `${activeTable.name} · ${seatedPeopleByTable.get(activeTable.id)?.length ?? 0}/${activeTable.capacity}`
              : "Зал"
        }
        unseatedCount={people.length - seatedCount}
      />

      {drag.ghost ? (
        <div
          aria-hidden
          className={styles.dragGhost}
          style={{ left: drag.ghost.x, top: drag.ghost.y }}
        >
          {drag.ghost.label}
          {drag.ghost.count > 1 ? <small>{drag.ghost.count} чел.</small> : null}
        </div>
      ) : null}

      <PrintSheet couple={couple} seatedPeopleByTable={seatedPeopleByTable} tables={plan.tables} />
    </div>
  );
}
