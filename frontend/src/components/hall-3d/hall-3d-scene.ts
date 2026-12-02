import * as THREE from "three";
import { CHAIR, getChairSpots, getHallOutline, getTableSize } from "@/lib/hall-layout";
import type {
  InviteHall,
  InviteHallObjectKind,
  InviteTableShape,
} from "@/lib/invite-guest-types";
import type { Hall3DTheme } from "./hall-3d-theme";

/** Positions and sizes in metres, as on the hall plan. */
export type Hall3DTable = {
  capacity: number;
  /** The guest's table (or the one picked in the planner): pulses with light. */
  isHighlighted?: boolean;
  /** Shown over the table; tables without it stay unnamed. */
  label?: string;
  rotation?: number;
  shape?: InviteTableShape;
  size?: number;
  x: number;
  y: number;
};

export type Hall3DObject = {
  height: number;
  /** Picked in the planner: lit a little. */
  isHighlighted?: boolean;
  kind: InviteHallObjectKind;
  label?: string;
  rotation?: number;
  width: number;
  x: number;
  y: number;
};

/** A caption drawn in HTML over the canvas, pinned to a point of the scene. */
export type HallLabel = {
  kind: "landmark" | "mine" | "table";
  point: THREE.Vector3;
  text: string;
};

/** Real heights in metres. */
export const TABLE_HEIGHT = 0.75;
/** A thin kerb along the outline: draws the hall's border, hides nothing. */
const WALL = { height: 0.1, thickness: 0.06 };

/**
 * The hall at real scale: floor, walls, lights, matte table blocks with chairs
 * and landmarks. Scene origin is the hall's centre. Plain three.js, no DOM.
 */
export function buildHallScene({
  hall,
  objects,
  tables,
  theme: colors,
}: {
  hall: InviteHall;
  objects: Hall3DObject[];
  tables: Hall3DTable[];
  theme: Hall3DTheme;
}) {
  // Plan coordinates start at the hall's top-left corner.
  const toSceneX = (x: number) => x - hall.width / 2;
  const toSceneZ = (y: number) => y - hall.length / 2;
  const span = Math.max(hall.width, hall.length);
  const scene = new THREE.Scene();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };
  const labels: HallLabel[] = [];
  // Far enough to see any hall whole; the fog starts beyond it.
  const cameraDistance = span * 1.6;

  scene.background = new THREE.Color(colors.background);
  scene.fog = new THREE.Fog(colors.background, cameraDistance * 1.25, cameraDistance * 2.2);

  // Floor far beyond the hall so its edges fade into the dark. On a light palette it is
  // unlit, the page's own colour, so the hall sits on the invitation instead of in a grey box.
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(span * 6, span * 6)),
    track(
      colors.isLight
        ? new THREE.MeshBasicMaterial({ color: colors.background })
        : new THREE.MeshStandardMaterial({ color: colors.background, roughness: 1 }),
    ),
  );

  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // The hall's floor follows the walls the couple drew on the plan.
  const corners = getHallOutline(hall).map(
    (point) => [toSceneX(point.x), toSceneZ(point.y)] as const,
  );
  const outline = new THREE.Shape();

  // Shape is drawn in x/−z (rotated onto the floor below), so z maps to −y here.
  outline.moveTo(corners[0][0], -corners[0][1]);
  corners.slice(1).forEach(([x, z]) => outline.lineTo(x, -z));
  outline.closePath();

  const hallFloor = new THREE.Mesh(
    track(new THREE.ShapeGeometry(outline)),
    track(new THREE.MeshStandardMaterial({ color: colors.hallFloor, roughness: 0.95 })),
  );

  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.y = 0.002;
  hallFloor.receiveShadow = true;
  scene.add(hallFloor);

  const wallMaterial = track(new THREE.MeshStandardMaterial({ color: colors.wall, roughness: 0.6 }));

  corners.forEach(([x1, z1], index) => {
    const [x2, z2] = corners[(index + 1) % corners.length];
    const length = Math.hypot(x2 - x1, z2 - z1);
    // Overlap by a thickness so corners close without gaps.
    const wall = new THREE.Mesh(
      track(new THREE.BoxGeometry(length + WALL.thickness, WALL.height, WALL.thickness)),
      wallMaterial,
    );

    wall.position.set((x1 + x2) / 2, WALL.height / 2, (z1 + z2) / 2);
    wall.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
  });

  // A light palette is lit softly all round; the dark studio keeps its single spotlight.
  scene.add(new THREE.AmbientLight("#ffffff", colors.isLight ? 0.95 : 0.12));

  // No falloff with distance: the same light for a 6 m room and a 60 m hall.
  const key = new THREE.SpotLight("#ffffff", colors.isLight ? 1.6 : 5, 0, Math.PI / 4.5, 0.85, 0);

  key.position.set(-span * 0.2, span * 1.3, span * 0.35);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight("#ffffff", 0.35);

  fill.position.set(span * 0.75, span * 0.4, span);
  scene.add(fill);

  const tableMaterial = track(
    new THREE.MeshStandardMaterial({ color: colors.table, roughness: 0.7, metalness: 0 }),
  );
  const chairMaterial = track(new THREE.MeshStandardMaterial({ color: colors.chair, roughness: 0.8 }));
  // Chair = seat block plus a back on its +z side; both scaled per table.
  const seatGeometry = track(new THREE.BoxGeometry(CHAIR, 0.45, CHAIR).translate(0, 0.225, 0));
  const backGeometry = track(
    new THREE.BoxGeometry(CHAIR, 0.45, 0.06).translate(0, 0.45 + 0.225, CHAIR / 2 - 0.03),
  );
  const chairMatrices: THREE.Matrix4[] = [];
  const glowMaterial = track(
    new THREE.MeshStandardMaterial({
      color: colors.accent,
      emissive: colors.accent,
      emissiveIntensity: colors.isLight ? 0.9 : 2.4,
      roughness: 0.4,
    }),
  );
  const glowIntensity = glowMaterial.emissiveIntensity;
  const glows: THREE.PointLight[] = [];

  tables.forEach((table) => {
    const { depth, width } = getTableSize(table);
    const x = toSceneX(table.x);
    const z = toSceneZ(table.y);
    const isRound = table.shape !== "rect" && table.shape !== "square";
    const group = new THREE.Group();

    group.position.set(x, 0, z);
    group.rotation.y = -((table.rotation ?? 0) * Math.PI) / 180;
    scene.add(group);

    const top = new THREE.Mesh(
      isRound
        ? track(new THREE.CylinderGeometry(width / 2, width / 2, TABLE_HEIGHT, 48))
        : track(new THREE.BoxGeometry(width, TABLE_HEIGHT, depth)),
      table.isHighlighted ? glowMaterial : tableMaterial,
    );

    top.position.y = TABLE_HEIGHT / 2;
    top.castShadow = true;
    top.receiveShadow = !table.isHighlighted;
    group.add(top);
    group.updateMatrixWorld();

    const { size, spots } = getChairSpots(table, width, depth);
    const scale = size / CHAIR;

    for (const spot of spots) {
      chairMatrices.push(
        group.matrixWorld
          .clone()
          .multiply(
            new THREE.Matrix4().compose(
              new THREE.Vector3(spot.x, 0, spot.z),
              new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spot.rotation),
              new THREE.Vector3(scale, scale, scale),
            ),
          ),
      );
    }

    if (table.isHighlighted) {
      // Glow spills onto the chairs and the floor around, like a lamp above the table.
      const glow = new THREE.PointLight(colors.accent, 40, 9, 1.6);

      glow.position.set(0, TABLE_HEIGHT, 0);
      top.add(glow);
      glows.push(glow);
    }

    if (table.label) {
      labels.push({
        kind: table.isHighlighted ? "mine" : "table",
        point: new THREE.Vector3(x, TABLE_HEIGHT + 0.3, z),
        text: table.label,
      });
    }
  });

  const stageMaterial = track(new THREE.MeshStandardMaterial({ color: colors.stage, roughness: 0.55 }));
  const floorMaterial = track(
    // Metal without an environment map turns muddy on a light palette.
    new THREE.MeshStandardMaterial({
      color: colors.danceFloor,
      metalness: colors.isLight ? 0 : 0.25,
      roughness: colors.isLight ? 0.6 : 0.22,
    }),
  );
  const frameMaterial = track(new THREE.MeshStandardMaterial({ color: colors.frame, roughness: 0.6 }));
  const barMaterial = track(new THREE.MeshStandardMaterial({ color: colors.bar, roughness: 0.5 }));
  const pickedMaterial = track(
    new THREE.MeshStandardMaterial({
      color: colors.accent,
      emissive: colors.accent,
      emissiveIntensity: 0.5,
    }),
  );

  // Landmarks at real height: a stage platform, a glossy dance floor, a doorway, a bar counter.
  objects.forEach((object) => {
    const { height: depth, width } = object;
    const group = new THREE.Group();
    let top = 0;

    group.position.set(toSceneX(object.x), 0, toSceneZ(object.y));
    group.rotation.y = -((object.rotation ?? 0) * Math.PI) / 180;
    scene.add(group);

    const block = (w: number, h: number, d: number, material: THREE.Material, y = h / 2) => {
      const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), material);

      mesh.position.y = y;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      return mesh;
    };

    if (object.kind === "stage") {
      top = 0.5;
      block(width, top, depth, object.isHighlighted ? pickedMaterial : stageMaterial);
    } else if (object.kind === "dancefloor") {
      top = 0.04;
      block(width, top, depth, object.isHighlighted ? pickedMaterial : floorMaterial);
    } else if (object.kind === "bar") {
      top = 1.1;
      block(width, top, depth, object.isHighlighted ? pickedMaterial : barMaterial);
    } else {
      // Entrance: two posts and a lintel over a threshold strip.
      const post = 0.14;
      const height = 2.1;
      const material = object.isHighlighted ? pickedMaterial : frameMaterial;

      top = height;
      block(width, 0.02, depth, material);
      block(post, height, post, material).position.x = -width / 2 + post / 2;
      block(post, height, post, material).position.x = width / 2 - post / 2;
      block(width, post, post, material, height - post / 2);
    }

    if (object.label) {
      labels.push({
        kind: "landmark",
        point: new THREE.Vector3(group.position.x, top + 0.3, group.position.z),
        text: object.label,
      });
    }
  });

  // All chairs in two draw calls, however big the hall.
  for (const geometry of [seatGeometry, backGeometry]) {
    const chairs = new THREE.InstancedMesh(geometry, chairMaterial, chairMatrices.length);

    chairMatrices.forEach((matrix, index) => chairs.setMatrixAt(index, matrix));
    chairs.castShadow = true;
    chairs.receiveShadow = true;
    scene.add(chairs);
    disposables.push(chairs);
  }

  const highlighted = tables.find((table) => table.isHighlighted);

  return {
    cameraDistance,
    /** Where the guest's table stands, in scene coordinates. */
    focusPoint: highlighted ? { x: toSceneX(highlighted.x), z: toSceneZ(highlighted.y) } : null,
    hasPulse: glows.length > 0,
    labels,
    scene,
    span,
    dispose() {
      disposables.forEach((item) => item.dispose());
    },
    /** Slow breathing light on the guest's table; `pulse` runs 0–1. */
    setPulse(pulse: number) {
      glowMaterial.emissiveIntensity = glowIntensity * (0.45 + 0.55 * pulse);
      glows.forEach((light) => (light.intensity = 12 + 40 * pulse));
    },
  };
}
