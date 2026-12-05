import type {
  InviteHall,
  InviteHallCorner,
  InviteHallObject,
  InviteHallObjectKind,
  InviteSeating,
  InviteTable,
  InviteTableShape,
} from "@/lib/invite-guest-types";

/**
 * The hall plan works in metres: positions from the hall's top-left corner,
 * sizes of tables and landmarks as they are in the room. Plans saved before
 * that are in percent of a 16:10 hall and are converted on read.
 */

/** A 16:10 hall of 20 × 12.5 m: the size old percent plans are read as. */
export const DEFAULT_HALL: InviteHall = { length: 12.5, width: 20 };
export const HALL_SIZE_LIMITS = { max: 100, min: 5 } as const;

/** Rectangular tables are 0.9 m deep; only their length changes. */
const RECT_DEPTH = 0.9;

/** How far each shape can be resized, in metres (diameter, side or length). */
const SIZE_LIMITS: Record<InviteTableShape, { max: number; min: number }> = {
  rect: { max: 20, min: 1 },
  round: { max: 4, min: 0.8 },
  square: { max: 4, min: 0.8 },
};

/** A chair and the gap to the table, in metres. */
export const CHAIR = 0.45;
const CHAIR_GAP = 0.1;
const GRID_STEP = 0.5;

type TableGeometry = Pick<InviteTable, "capacity" | "rotation" | "shape" | "size">;
type Footprint = { depth: number; rotation?: number; width: number };

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

export function clampTableSize(shape: InviteTableShape | undefined, size: number) {
  const limits = SIZE_LIMITS[shape ?? "round"];

  return round2(clamp(size, limits.min, limits.max));
}

/** Banquet sizes: a round for 10 is about 1.8 m, a long table 0.65 m per seat a side. */
export function getDefaultTableSize(capacity: number, shape: InviteTableShape | undefined) {
  if (shape === "rect") {
    return clampTableSize("rect", Math.ceil(capacity / 2) * 0.65 + 0.2);
  }

  if (shape === "square") {
    return clampTableSize("square", Math.ceil(capacity / 4) * 0.65 + 0.2);
  }

  return clampTableSize("round", 0.9 + capacity * 0.09);
}

/** Unturned table footprint in metres: `width` along the table, `depth` across it. */
export function getTableSize(table: Pick<InviteTable, "capacity" | "shape" | "size">) {
  const width = table.size ?? getDefaultTableSize(table.capacity, table.shape);

  return { depth: table.shape === "rect" ? RECT_DEPTH : width, width };
}

/** Box a turned rectangle takes up in the hall, in metres. */
export function getRectBounds({ depth, rotation, width }: Footprint) {
  const angle = ((rotation ?? 0) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));

  return { depth: width * sin + depth * cos, width: width * cos + depth * sin };
}

export function getTableBounds(table: TableGeometry) {
  return getRectBounds({ ...getTableSize(table), rotation: table.rotation });
}

function clampBounds(hall: InviteHall, { depth, width }: Footprint, x: number, y: number) {
  const halfWidth = Math.min(width / 2, hall.width / 2);
  const halfDepth = Math.min(depth / 2, hall.length / 2);

  return {
    x: round2(clamp(x, halfWidth, hall.width - halfWidth)),
    y: round2(clamp(y, halfDepth, hall.length - halfDepth)),
  };
}

/** Keeps a table, turned or not, fully inside the hall. */
export function clampTablePosition(hall: InviteHall, table: TableGeometry, x: number, y: number) {
  return clampBounds(hall, getTableBounds(table), x, y);
}

type ObjectGeometry = Pick<InviteHallObject, "height" | "rotation" | "width">;

/** Keeps a stage, dance floor or other landmark fully inside the hall. */
export function clampObjectPosition(
  hall: InviteHall,
  object: ObjectGeometry,
  x: number,
  y: number,
) {
  return clampBounds(
    hall,
    getRectBounds({ depth: object.height, rotation: object.rotation, width: object.width }),
    x,
    y,
  );
}

/** Keeps a landmark's size sensible: at least visible, never bigger than the hall. */
export function clampObjectSize(hall: InviteHall, width: number, height: number) {
  return {
    height: round2(clamp(height, 0.3, hall.length)),
    width: round2(clamp(width, 0.3, hall.width)),
  };
}

export function hasHallPosition(table: Pick<InviteTable, "x" | "y">) {
  return table.x !== undefined && table.y !== undefined;
}

/** Grid spot for the n-th table: rows with room for chairs and aisles. */
export function getAutoPosition(hall: InviteHall, index: number, table: TableGeometry) {
  const step = 3.4;
  const columns = Math.max(1, Math.floor((hall.width - 1) / step));
  const rows = Math.max(1, Math.floor((hall.length - 1) / step));
  const page = Math.floor(index / (columns * rows));
  const slot = index % (columns * rows);

  return clampTablePosition(
    hall,
    table,
    2.2 + (slot % columns) * step + page * 0.6,
    2.2 + Math.floor(slot / columns) * step + page * 0.6,
  );
}

/** Places tables that have no spot yet; tables already on the plan stay put. */
export function withHallPositions<T extends InviteTable>(hall: InviteHall, tables: T[]) {
  return tables.map((table, index) =>
    hasHallPosition(table) ? table : { ...table, ...getAutoPosition(hall, index, table) },
  ) as Array<T & { x: number; y: number }>;
}

/** Turn snapped to 15° steps, kept in 0–359. */
export function snapRotation(degrees: number) {
  return (((Math.round(degrees / 15) * 15) % 360) + 360) % 360;
}

/** Snaps to the half-metre grid drawn on the plan. */
export function snapToGrid(x: number, y: number) {
  return {
    x: round2(Math.round(x / GRID_STEP) * GRID_STEP),
    y: round2(Math.round(y / GRID_STEP) * GRID_STEP),
  };
}

type SeatingGeometry = Pick<InviteSeating, "hall" | "tables"> & {
  objects?: InviteHallObject[];
};

/** Plans in percent (made before metres) become metres in the 20 × 12.5 m hall they were drawn for. */
export function normalizeSeating<T extends SeatingGeometry>(seating: T) {
  if (seating.hall) {
    const { length, width } = seating.hall;
    // A legacy cut-out becomes a plain outline; a rectangle keeps no outline at all.
    const hall: InviteHall =
      seating.hall.outline || seating.hall.cutout
        ? { length, outline: getHallOutline(seating.hall), width }
        : { length, width };

    return { ...seating, hall, objects: seating.objects ?? [] };
  }

  const hall = DEFAULT_HALL;
  const toX = (percent: number) => round2((percent / 100) * hall.width);
  const toY = (percent: number) => round2((percent / 100) * hall.length);

  return {
    ...seating,
    hall,
    objects: (seating.objects ?? []).map((object) => ({
      ...object,
      height: toY(object.height),
      width: toX(object.width),
      x: toX(object.x),
      y: toY(object.y),
    })),
    tables: seating.tables.map(({ width, ...table }) => ({
      ...table,
      ...(width ? { size: clampTableSize(table.shape, toX(width)) } : {}),
      ...(hasHallPosition(table) ? { x: toX(table.x as number), y: toY(table.y as number) } : {}),
    })),
  };
}

export type HallPoint = { x: number; y: number };

/** The plan's full rectangle, clockwise from the top-left corner. */
function getRectOutline(hall: Pick<InviteHall, "length" | "width">): HallPoint[] {
  return [
    { x: 0, y: 0 },
    { x: hall.width, y: 0 },
    { x: hall.width, y: hall.length },
    { x: 0, y: hall.length },
  ];
}

/** An early build stored an L-shape as a cut-out corner; read it as an outline. */
function cutoutToOutline(hall: InviteHall): HallPoint[] | undefined {
  const cutout = hall.cutout;

  if (!cutout) {
    return undefined;
  }

  const w = hall.width;
  const l = hall.length;
  const cw = Math.min(cutout.width, w - 1);
  const cl = Math.min(cutout.length, l - 1);
  const shapes: Record<InviteHallCorner, HallPoint[]> = {
    ne: [{ x: 0, y: 0 }, { x: w - cw, y: 0 }, { x: w - cw, y: cl }, { x: w, y: cl }, { x: w, y: l }, { x: 0, y: l }],
    nw: [{ x: cw, y: 0 }, { x: w, y: 0 }, { x: w, y: l }, { x: 0, y: l }, { x: 0, y: cl }, { x: cw, y: cl }],
    se: [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: l - cl }, { x: w - cw, y: l - cl }, { x: w - cw, y: l }, { x: 0, y: l }],
    sw: [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: l }, { x: cw, y: l }, { x: cw, y: l - cl }, { x: 0, y: l - cl }],
  };

  return shapes[cutout.corner];
}

/** The hall's walls: the drawn outline, or the whole plan when there is none. */
export function getHallOutline(hall: InviteHall): HallPoint[] {
  return hall.outline ?? cutoutToOutline(hall) ?? getRectOutline(hall);
}

/** Starting shapes the couple then adjusts by dragging corners. */
export const HALL_SHAPE_TEMPLATES = {
  l: {
    label: "Г",
    outline: ({ length: l, width: w }: Pick<InviteHall, "length" | "width">) => [
      { x: 0, y: 0 },
      { x: round2(w * 0.6), y: 0 },
      { x: round2(w * 0.6), y: round2(l * 0.45) },
      { x: w, y: round2(l * 0.45) },
      { x: w, y: l },
      { x: 0, y: l },
    ],
  },
  rect: { label: "Прямоугольник", outline: () => undefined },
  u: {
    label: "П",
    outline: ({ length: l, width: w }: Pick<InviteHall, "length" | "width">) => [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: l },
      { x: round2(w * 0.65), y: l },
      { x: round2(w * 0.65), y: round2(l * 0.55) },
      { x: round2(w * 0.35), y: round2(l * 0.55) },
      { x: round2(w * 0.35), y: l },
      { x: 0, y: l },
    ],
  },
} satisfies Record<
  string,
  { label: string; outline: (hall: Pick<InviteHall, "length" | "width">) => HallPoint[] | undefined }
>;

export type HallShapeTemplate = keyof typeof HALL_SHAPE_TEMPLATES;

/** New plan size: the outline stretches with it, so walls stay where the couple drew them relative to the room. */
export function resizeHall(hall: InviteHall, width: number, length: number): InviteHall {
  const outline = hall.outline ?? cutoutToOutline(hall);

  return {
    length,
    ...(outline
      ? {
          outline: outline.map((point) => ({
            x: round2((point.x / hall.width) * width),
            y: round2((point.y / hall.length) * length),
          })),
        }
      : {}),
    width,
  };
}

/** A dragged corner: on the half-metre grid, inside the plan, lined up with its neighbours when close. */
export function placeOutlinePoint(
  hall: Pick<InviteHall, "length" | "width">,
  point: HallPoint,
  neighbours: HallPoint[],
  align = true,
) {
  let { x, y } = snapToGrid(clamp(point.x, 0, hall.width), clamp(point.y, 0, hall.length));

  if (align) {
    // Walls stay straight: a corner within half a metre of a neighbour's line joins it.
    for (const neighbour of neighbours) {
      if (Math.abs(point.x - neighbour.x) < 0.5) {
        x = neighbour.x;
      }

      if (Math.abs(point.y - neighbour.y) < 0.5) {
        y = neighbour.y;
      }
    }
  }

  return { x: round2(x), y: round2(y) };
}

/** Even-odd ray test: is a point inside the hall's walls. */
export function isPointInOutline(point: HallPoint, outline: HallPoint[]) {
  let inside = false;

  for (let i = 0, j = outline.length - 1; i < outline.length; j = i, i += 1) {
    const a = outline[i];
    const b = outline[j];

    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }

  return inside;
}

/** True when the whole table (its turned footprint) stands inside the walls. */
export function isTableInsideHall(hall: InviteHall, table: TableGeometry & Pick<InviteTable, "x" | "y">) {
  if (!hasHallPosition(table)) {
    return true;
  }

  const outline = getHallOutline(hall);
  const { depth, width } = getTableSize(table);
  const angle = ((table.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // A hair inside the corners, so a table flush against a wall still counts as in.
  const inset = 0.98;

  return [
    [0, 0],
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].every(([sx, sy]) => {
    const dx = ((sx * width) / 2) * inset;
    const dy = ((sy * depth) / 2) * inset;

    return isPointInOutline(
      { x: (table.x as number) + dx * cos - dy * sin, y: (table.y as number) + dx * sin + dy * cos },
      outline,
    );
  });
}

export function getOutlineEdgeLength(a: HallPoint, b: HallPoint) {
  return Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 10) / 10;
}

/** Keeps everything inside a hall after its size changed: tables and landmarks keep their size. */
export function fitIntoHall<T extends InviteTable, O extends InviteHallObject>(
  hall: InviteHall,
  tables: T[],
  objects: O[],
) {
  return {
    objects: objects.map((object) => {
      const size = clampObjectSize(hall, object.width, object.height);

      return { ...object, ...size, ...clampObjectPosition(hall, { ...object, ...size }, object.x, object.y) };
    }),
    tables: tables.map((table) =>
      hasHallPosition(table)
        ? { ...table, ...clampTablePosition(hall, table, table.x as number, table.y as number) }
        : table,
    ),
  };
}

/** Captions and real starting sizes of each landmark, in metres. */
export const HALL_OBJECT_PRESETS: Record<
  InviteHallObjectKind,
  { height: number; label: string; width: number }
> = {
  bar: { height: 1.2, label: "Бар", width: 4 },
  dancefloor: { height: 6, label: "Танцпол", width: 6 },
  entrance: { height: 0.5, label: "Вход", width: 1.8 },
  stage: { height: 3, label: "Сцена", width: 6 },
};

/** Where a new landmark goes: stage at the far wall, entrance at the near one. */
export function getObjectPresetPosition(hall: InviteHall, kind: InviteHallObjectKind) {
  const { height, width } = HALL_OBJECT_PRESETS[kind];
  const place = {
    bar: { x: hall.width - 1.5, y: hall.length / 2 },
    dancefloor: { x: hall.width / 2, y: hall.length / 2 },
    entrance: { x: hall.width / 2, y: hall.length },
    stage: { x: hall.width / 2, y: 0 },
  }[kind];

  return clampObjectPosition(hall, { height, width }, place.x, place.y);
}

export function getHallObjectLabel(object: Pick<InviteHallObject, "kind" | "label">) {
  return object.label?.trim() || HALL_OBJECT_PRESETS[object.kind].label;
}

export type ChairSpot = { rotation: number; x: number; z: number };

/**
 * Chairs around a table in its own frame (metres), back turned away from the table.
 * A chair whose back faces +z is turned by `rotation` around y.
 */
export function getChairSpots(
  table: Pick<InviteTable, "capacity" | "shape">,
  width: number,
  depth: number,
) {
  const count = table.capacity;
  const spots: ChairSpot[] = [];

  if (table.shape === "rect" || table.shape === "square") {
    // Rectangles seat both long sides; squares go round all four.
    const sides =
      table.shape === "rect"
        ? [
            { along: width, normal: { x: 0, z: 1 }, offset: depth / 2 },
            { along: width, normal: { x: 0, z: -1 }, offset: depth / 2 },
          ]
        : [
            { along: width, normal: { x: 0, z: 1 }, offset: depth / 2 },
            { along: depth, normal: { x: 1, z: 0 }, offset: width / 2 },
            { along: width, normal: { x: 0, z: -1 }, offset: depth / 2 },
            { along: depth, normal: { x: -1, z: 0 }, offset: width / 2 },
          ];
    const perSide = sides.map(
      (_, index) => Math.floor(count / sides.length) + (index < count % sides.length ? 1 : 0),
    );
    const size = Math.min(
      CHAIR,
      ...sides.map((side, index) =>
        perSide[index] ? (side.along / perSide[index]) * 0.78 : CHAIR,
      ),
    );

    sides.forEach((side, index) => {
      const seats = perSide[index];
      const distance = side.offset + CHAIR_GAP + size / 2;

      for (let seat = 0; seat < seats; seat += 1) {
        const along = -side.along / 2 + (side.along / seats) * (seat + 0.5);

        spots.push({
          // Along the side: x for the ±z sides, z for the ±x sides.
          rotation: Math.atan2(side.normal.x, side.normal.z),
          x: side.normal.x * distance + (side.normal.z ? along : 0),
          z: side.normal.z * distance + (side.normal.x ? along : 0),
        });
      }
    });

    return { size, spots };
  }

  const ring = width / 2 + CHAIR_GAP;
  const size = Math.min(CHAIR, ((2 * Math.PI * (ring + CHAIR / 2)) / Math.max(count, 1)) * 0.78);

  for (let seat = 0; seat < count; seat += 1) {
    const angle = (seat / count) * Math.PI * 2;
    const distance = ring + size / 2;

    spots.push({
      rotation: Math.atan2(Math.cos(angle), Math.sin(angle)),
      x: Math.cos(angle) * distance,
      z: Math.sin(angle) * distance,
    });
  }

  return { size, spots };
}

/** Lowest «Стол N» not taken yet, so deleting a table never leaves two «Стол 3». */
export function getNextTableName(tables: Pick<InviteTable, "name">[]) {
  const taken = new Set(tables.map((table) => table.name.trim().toLowerCase()));
  let number = 1;

  while (taken.has(`стол ${number}`)) {
    number += 1;
  }

  return `Стол ${number}`;
}
