import { useState } from "react";
import {
  clampObjectPosition,
  clampTablePosition,
  fitIntoHall,
  getAutoPosition,
  getNextTableName,
  getObjectPresetPosition,
  HALL_OBJECT_PRESETS,
  hasHallPosition,
  normalizeSeating,
  snapRotation,
} from "@/lib/hall-layout";
import {
  INVITE_GUEST_LIMITS,
  type InviteHall,
  type InviteHallObject,
  type InviteHallObjectKind,
  type InviteSeating,
  type InviteTable,
  type InviteTableShape,
} from "@/lib/invite-guest-types";
import {
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type History,
} from "@/lib/seating-history";

export type Plan = Pick<InviteSeating, "assignments" | "objects" | "tables"> & { hall: InviteHall };

const DEFAULT_CAPACITY = 10;

/**
 * The plan with undo/redo and every edit the editor makes to it. `revision`
 * grows with each change, so autosave knows when there is something to send.
 * Adding returns the new item's id, for the editor to select it, or null over a limit.
 */
export function useSeatingPlan(initialSeating: InviteSeating, isReadOnly: boolean) {
  const [history, setHistory] = useState<History<Plan>>(() =>
    // Old plans in percent become metres here; the first save stores them that way.
    createHistory(normalizeSeating(initialSeating)),
  );
  const [revision, setRevision] = useState(0);
  const plan = history.present;
  const { hall } = plan;

  /** Every edit goes through here: one undo step, then an autosave. */
  function updatePlan(update: (current: Plan) => Plan, key: string | null = null) {
    if (isReadOnly) {
      return;
    }

    setHistory((current) => pushHistory(current, update(current.present), key));
    setRevision((current) => current + 1);
  }

  function updateTable(tableId: string, update: Partial<InviteTable>, key: string | null = null) {
    updatePlan(
      (current) => ({
        ...current,
        tables: current.tables.map((table) =>
          table.id === tableId ? { ...table, ...update } : table,
        ),
      }),
      key,
    );
  }

  /** Keeps a table inside the hall after any change of its size or turn. */
  function updateTableInHall(
    table: InviteTable,
    update: Partial<InviteTable>,
    key: string | null = null,
  ) {
    const next = { ...table, ...update };

    updateTable(
      table.id,
      hasHallPosition(table)
        ? { ...update, ...clampTablePosition(hall, next, next.x as number, next.y as number) }
        : update,
      key,
    );
  }

  function updateObject(
    objectId: string,
    update: Partial<InviteHallObject>,
    key: string | null = null,
  ) {
    updatePlan(
      (current) => ({
        ...current,
        objects: current.objects.map((object) =>
          object.id === objectId ? { ...object, ...update } : object,
        ),
      }),
      key,
    );
  }

  // The server refuses a plan over these limits, and every later save with it.
  const canAddTable = !isReadOnly && plan.tables.length < INVITE_GUEST_LIMITS.tablesPerSite;
  const canAddObject = !isReadOnly && plan.objects.length < INVITE_GUEST_LIMITS.hallObjectsPerSite;

  return {
    canAddObject,
    canAddTable,
    canRedo: history.future.length > 0,
    canUndo: history.past.length > 0,
    plan,
    revision,
    updateObject,
    updateTable,
    updateTableInHall,

    // Nothing to undo: no new revision, so Ctrl Z does not send an unchanged plan.
    undo() {
      if (history.past.length === 0) {
        return;
      }

      setHistory(undoHistory);
      setRevision((current) => current + 1);
    },

    redo() {
      if (history.future.length === 0) {
        return;
      }

      setHistory(redoHistory);
      setRevision((current) => current + 1);
    },

    seat(personIds: string[], tableId: string) {
      updatePlan((current) => ({
        ...current,
        assignments: {
          ...current.assignments,
          ...Object.fromEntries(personIds.map((personId) => [personId, tableId])),
        },
      }));
    },

    unseat(personId: string) {
      updatePlan((current) => {
        const assignments = { ...current.assignments };

        delete assignments[personId];

        return { ...current, assignments };
      });
    },

    /** Walls drawn on the plan or a new plan size: tables keep their size and are pulled back inside. */
    changeHall(next: InviteHall) {
      updatePlan(
        (current) => ({
          ...current,
          hall: next,
          ...fitIntoHall(next, current.tables, current.objects),
        }),
        "hall",
      );
    },

    addTable(shape: InviteTableShape) {
      if (!canAddTable) {
        return null;
      }

      const id = crypto.randomUUID();

      updatePlan((current) => {
        const table = { capacity: DEFAULT_CAPACITY, shape };

        return {
          ...current,
          tables: [
            ...current.tables,
            {
              ...table,
              ...getAutoPosition(current.hall, current.tables.length, table),
              id,
              name: getNextTableName(current.tables),
            },
          ],
        };
      });

      return id;
    },

    /** The couple's table is a real table, so its seats count and guests can sit there. */
    addCoupleTable() {
      if (!canAddTable) {
        return null;
      }

      const id = crypto.randomUUID();

      updatePlan((current) => {
        const table = { capacity: 2, shape: "rect" as const };
        const stage = current.objects.find((object) => object.kind === "stage");

        return {
          ...current,
          tables: [
            ...current.tables,
            {
              ...table,
              ...clampTablePosition(
                current.hall,
                table,
                stage?.x ?? current.hall.width / 2,
                (stage ? stage.y + stage.height / 2 : 0) + 1.2,
              ),
              id,
              name: "Стол молодожёнов",
            },
          ],
        };
      });

      return id;
    },

    duplicateTable(table: InviteTable) {
      if (!canAddTable) {
        return null;
      }

      const id = crypto.randomUUID();
      const source = {
        ...table,
        ...(hasHallPosition(table) ? {} : getAutoPosition(hall, 0, table)),
      };

      updatePlan((current) => ({
        ...current,
        tables: [
          ...current.tables,
          {
            ...source,
            ...clampTablePosition(
              hall,
              source,
              (source.x as number) + 1.5,
              (source.y as number) + 1.5,
            ),
            id,
            name: getNextTableName(current.tables),
          },
        ],
      }));

      return id;
    },

    /** False when the couple cancels: people at the table would lose their seats. */
    removeTable(table: InviteTable) {
      const seated = Object.values(plan.assignments).filter(
        (tableId) => tableId === table.id,
      ).length;

      if (
        seated > 0 &&
        !window.confirm(`Убрать «${table.name}»? Гости за ним останутся без места.`)
      ) {
        return false;
      }

      updatePlan((current) => ({
        ...current,
        assignments: Object.fromEntries(
          Object.entries(current.assignments).filter(([, tableId]) => tableId !== table.id),
        ),
        tables: current.tables.filter((item) => item.id !== table.id),
      }));

      return true;
    },

    rotateTable(table: InviteTable, degrees: number) {
      if ((table.shape ?? "round") === "round") {
        return;
      }

      updateTableInHall(table, { rotation: snapRotation((table.rotation ?? 0) + degrees) });
    },

    addObject(kind: InviteHallObjectKind) {
      if (!canAddObject) {
        return null;
      }

      const id = crypto.randomUUID();
      const { height, width } = HALL_OBJECT_PRESETS[kind];

      updatePlan((current) => ({
        ...current,
        objects: [
          ...current.objects,
          { height, id, kind, width, ...getObjectPresetPosition(current.hall, kind) },
        ],
      }));

      return id;
    },

    duplicateObject(object: InviteHallObject) {
      if (!canAddObject) {
        return null;
      }

      const id = crypto.randomUUID();

      updatePlan((current) => ({
        ...current,
        objects: [
          ...current.objects,
          { ...object, id, ...clampObjectPosition(hall, object, object.x + 1.5, object.y + 1.5) },
        ],
      }));

      return id;
    },

    removeObject(object: InviteHallObject) {
      updatePlan((current) => ({
        ...current,
        objects: current.objects.filter((item) => item.id !== object.id),
      }));
    },

    rotateObject(object: InviteHallObject, degrees: number) {
      const rotation = snapRotation((object.rotation ?? 0) + degrees);

      updateObject(object.id, {
        rotation,
        ...clampObjectPosition(hall, { ...object, rotation }, object.x, object.y),
      });
    },
  };
}
