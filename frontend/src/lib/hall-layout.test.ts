import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clampObjectPosition,
  clampObjectSize,
  clampTablePosition,
  clampTableSize,
  DEFAULT_HALL,
  fitIntoHall,
  getAutoPosition,
  getChairSpots,
  getDefaultTableSize,
  getHallObjectLabel,
  getHallOutline,
  getOutlineEdgeLength,
  getNextTableName,
  getObjectPresetPosition,
  getRectBounds,
  getTableBounds,
  getTableSize,
  HALL_OBJECT_PRESETS,
  HALL_SHAPE_TEMPLATES,
  isPointInOutline,
  isTableInsideHall,
  normalizeSeating,
  placeOutlinePoint,
  resizeHall,
  snapRotation,
  snapToGrid,
  withHallPositions,
} from "./hall-layout";

const hall = { length: 12, width: 20 };
const round = { capacity: 10, shape: "round" as const };

test("tables have real banquet sizes", () => {
  assert.equal(getDefaultTableSize(10, "round"), 1.8);
  assert.equal(getDefaultTableSize(8, "round"), 1.62);
  assert.equal(getDefaultTableSize(10, "rect"), 3.45);
  assert.deepEqual(getTableSize({ capacity: 10, shape: "rect" }), { depth: 0.9, width: 3.45 });
  assert.deepEqual(getTableSize({ capacity: 10, shape: "rect", size: 6 }), { depth: 0.9, width: 6 });

  const square = getTableSize({ capacity: 8, shape: "square", size: 2 });

  assert.equal(square.width, square.depth);
});

test("resizing stays within what each shape allows", () => {
  assert.equal(clampTableSize("rect", 500), 20);
  assert.equal(clampTableSize("round", 0.1), 0.8);
  assert.equal(clampTableSize(undefined, 1.234), 1.23);
});

test("tables never leave the hall", () => {
  const { width } = getTableSize(round);

  assert.deepEqual(clampTablePosition(hall, round, -5, 50), {
    x: width / 2,
    y: hall.length - width / 2,
  });
  assert.deepEqual(clampTablePosition(hall, round, 10, 6), { x: 10, y: 6 });
});

test("a turned long table is measured by its turned box", () => {
  const table = { capacity: 10, rotation: 90, shape: "rect" as const, size: 10 };
  const bounds = getTableBounds(table);

  assert.ok(Math.abs(bounds.width - 0.9) < 0.001);
  assert.ok(Math.abs(bounds.depth - 10) < 0.001);
  assert.equal(clampTablePosition(hall, table, 10, 0).y, 5);
});

test("a table longer than the hall stays centred instead of jumping out", () => {
  const huge = { capacity: 40, shape: "rect" as const, size: 20 };

  assert.equal(clampTablePosition({ length: 12, width: 8 }, huge, 0, 6).x, 4);
});

test("auto layout gives distinct spots inside the hall", () => {
  const spots = Array.from({ length: 12 }, (_, index) => getAutoPosition(hall, index, round));
  const keys = new Set(spots.map((spot) => `${spot.x}:${spot.y}`));

  assert.equal(keys.size, 12);

  for (const spot of spots) {
    assert.ok(spot.x > 0 && spot.x < hall.width && spot.y > 0 && spot.y < hall.length);
  }
});

test("placing keeps tables the owner already moved", () => {
  const placed = withHallPositions(hall, [
    { capacity: 10, id: "a", name: "A", x: 15, y: 9 },
    { capacity: 10, id: "b", name: "B" },
  ]);

  assert.deepEqual([placed[0].x, placed[0].y], [15, 9]);
  assert.equal(typeof placed[1].x, "number");
});

test("old percent plans become metres in a 20 × 12.5 m hall", () => {
  const seating = normalizeSeating({
    assignments: {},
    objects: [{ height: 20, id: "o", kind: "stage" as const, width: 30, x: 50, y: 10 }],
    tables: [
      { capacity: 10, id: "t", name: "T", shape: "rect" as const, width: 25, x: 50, y: 40 },
      { capacity: 8, id: "u", name: "U" },
    ],
  });

  assert.deepEqual(seating.hall, DEFAULT_HALL);
  assert.deepEqual(seating.tables[0], {
    capacity: 10,
    id: "t",
    name: "T",
    shape: "rect",
    size: 5,
    x: 10,
    y: 5,
  });
  assert.deepEqual(seating.tables[1], { capacity: 8, id: "u", name: "U" });
  assert.deepEqual(
    [seating.objects[0].x, seating.objects[0].y, seating.objects[0].width, seating.objects[0].height],
    [10, 1.25, 6, 2.5],
  );
});

test("plans already in metres are left alone", () => {
  const tables = [{ capacity: 10, id: "t", name: "T", size: 2, x: 3, y: 4 }];
  const seating = normalizeSeating({ assignments: {}, hall, objects: [], tables });

  assert.equal(seating.tables, tables);
  assert.deepEqual(seating.hall, hall);
});

test("a hall without an outline is the whole plan; templates give L and U shapes", () => {
  assert.deepEqual(getHallOutline(hall), [
    { x: 0, y: 0 },
    { x: 20, y: 0 },
    { x: 20, y: 12 },
    { x: 0, y: 12 },
  ]);
  assert.equal(HALL_SHAPE_TEMPLATES.rect.outline(), undefined);
  assert.equal(HALL_SHAPE_TEMPLATES.l.outline(hall).length, 6);
  assert.equal(HALL_SHAPE_TEMPLATES.u.outline(hall).length, 8);
});

test("an early cut-out corner is read as an outline", () => {
  const seating = normalizeSeating({
    assignments: {},
    hall: { ...hall, cutout: { corner: "ne", length: 4, width: 6 } },
    tables: [],
  });

  assert.deepEqual(seating.hall, {
    length: 12,
    outline: [
      { x: 0, y: 0 },
      { x: 14, y: 0 },
      { x: 14, y: 4 },
      { x: 20, y: 4 },
      { x: 20, y: 12 },
      { x: 0, y: 12 },
    ],
    width: 20,
  });
});

test("resizing the plan stretches the drawn walls with it", () => {
  const lShape = { ...hall, outline: HALL_SHAPE_TEMPLATES.l.outline(hall) };
  const bigger = resizeHall(lShape, 30, 24);

  assert.deepEqual(bigger.outline?.[2], { x: 18, y: 10.8 });
  assert.equal(resizeHall(hall, 30, 24).outline, undefined);
});

test("dragged corners snap to the grid, stay on the plan and line up with neighbours", () => {
  assert.deepEqual(placeOutlinePoint(hall, { x: 25, y: -3 }, []), { x: 20, y: 0 });
  assert.deepEqual(placeOutlinePoint(hall, { x: 7.8, y: 4.2 }, [{ x: 8, y: 0 }]), { x: 8, y: 4 });
  assert.deepEqual(
    placeOutlinePoint(hall, { x: 7.8, y: 4.2 }, [{ x: 8, y: 0 }], false),
    { x: 8, y: 4 },
  );
  assert.deepEqual(placeOutlinePoint(hall, { x: 7.6, y: 4.2 }, [{ x: 7.4, y: 0 }]), { x: 7.4, y: 4 });
});

test("tables outside the drawn walls are found", () => {
  const lShape = { ...hall, outline: HALL_SHAPE_TEMPLATES.l.outline(hall) };

  assert.equal(isPointInOutline({ x: 3, y: 3 }, lShape.outline), true);
  assert.equal(isPointInOutline({ x: 17, y: 2 }, lShape.outline), false);
  assert.equal(isTableInsideHall(lShape, { ...round, x: 3, y: 3 }), true);
  assert.equal(isTableInsideHall(lShape, { ...round, x: 17, y: 2 }), false);
  // Straddling the inner corner's wall counts as outside.
  assert.equal(isTableInsideHall(lShape, { ...round, x: 12, y: 3 }), false);
  assert.equal(getOutlineEdgeLength({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
});

test("shrinking the hall pulls tables and landmarks back inside", () => {
  const small = { length: 6, width: 8 };
  const fitted = fitIntoHall(
    small,
    [{ capacity: 10, id: "t", name: "T", x: 18, y: 10 }],
    [{ height: 6, id: "o", kind: "dancefloor" as const, width: 12, x: 15, y: 9 }],
  );

  assert.deepEqual([fitted.tables[0].x, fitted.tables[0].y], [7.1, 5.1]);
  assert.deepEqual(
    [fitted.objects[0].width, fitted.objects[0].height, fitted.objects[0].x, fitted.objects[0].y],
    [8, 6, 4, 3],
  );
});

test("landmarks stay inside the hall, turned or not", () => {
  const stage = { height: 3, width: 6 };

  assert.deepEqual(clampObjectPosition(hall, stage, 0, 0), { x: 3, y: 1.5 });
  assert.ok(Math.abs(getRectBounds({ depth: 3, rotation: 90, width: 6 }).width - 3) < 0.001);
  assert.equal(clampObjectPosition(hall, { ...stage, rotation: 90 }, 10, 0).y, 3);
});

test("landmark presets fit the hall and keep their default caption", () => {
  for (const kind of Object.keys(HALL_OBJECT_PRESETS) as Array<keyof typeof HALL_OBJECT_PRESETS>) {
    const { height, width } = HALL_OBJECT_PRESETS[kind];
    const spot = getObjectPresetPosition(hall, kind);

    assert.deepEqual(clampObjectPosition(hall, { height, width }, spot.x, spot.y), spot);
  }

  assert.equal(getHallObjectLabel({ kind: "stage" }), "Сцена");
  assert.equal(getHallObjectLabel({ kind: "stage", label: "  " }), "Сцена");
  assert.equal(getHallObjectLabel({ kind: "bar", label: "Кенди-бар" }), "Кенди-бар");
  assert.deepEqual(clampObjectSize(hall, 0.1, 250), { height: 12, width: 0.3 });
});

test("snapping lands on the half-metre grid", () => {
  assert.deepEqual(snapToGrid(3.7, 8.24), { x: 3.5, y: 8 });
});

test("turns snap to 15° and wrap around", () => {
  assert.equal(snapRotation(44), 45);
  assert.equal(snapRotation(-20), 345);
  assert.equal(snapRotation(358), 0);
});

test("new tables take the lowest free number", () => {
  assert.equal(getNextTableName([]), "Стол 1");
  assert.equal(
    getNextTableName([{ name: "Стол 1" }, { name: "Стол 3" }, { name: "Стол молодожёнов" }]),
    "Стол 2",
  );
  assert.equal(getNextTableName([{ name: "стол 1" }, { name: " Стол 2 " }]), "Стол 3");
});

test("every seat gets a chair spot outside the table", () => {
  const roundSpots = getChairSpots({ capacity: 8, shape: "round" }, 1.6, 1.6);

  assert.equal(roundSpots.spots.length, 8);

  for (const spot of roundSpots.spots) {
    assert.ok(Math.hypot(spot.x, spot.z) > 0.8);
  }

  const rect = getChairSpots({ capacity: 7, shape: "rect" }, 3, 0.9);

  assert.equal(rect.spots.filter((spot) => spot.z > 0).length, 4);
  assert.equal(rect.spots.filter((spot) => spot.z < 0).length, 3);
});
