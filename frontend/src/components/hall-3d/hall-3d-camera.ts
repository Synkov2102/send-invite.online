import * as THREE from "three";
import type { InviteHall } from "@/lib/invite-guest-types";
import { TABLE_HEIGHT } from "./hall-3d-scene";

/** Tallest thing in a hall (the entrance frame), to keep it in the shot. */
const VIEW_HEIGHT = 2.4;
/** Camera direction: low and slightly side-on, so tables read as blocks. */
const VIEW = new THREE.Vector3(7, 11, 16).normalize();
/** Looking along a wide hall from its end, so it runs up a phone's tall card. */
const VIEW_SIDE = new THREE.Vector3(15, 13, -3.5).normalize();
/** Metres shown around the guest's table in focus: the table, its chairs and the neighbours. */
const FOCUS_RADIUS = 4;
/** Closest pinch zoom over the fitted view. */
const MAX_ZOOM = 4;

/**
 * Orthographic camera that fits the hall (or the guest's corner of it) into a
 * card of any proportions, with the guest's zoom and pan on top of the fit.
 * Sizes are the card's in CSS pixels.
 */
export function createHallCamera({
  cameraDistance,
  focusPoint,
  hall,
}: {
  cameraDistance: number;
  focusPoint: { x: number; z: number } | null;
  hall: InviteHall;
}) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, cameraDistance * 4);
  const halfWidth = hall.width / 2;
  const halfLength = hall.length / 2;
  const bounds = new THREE.Box3();
  // The whole hall in camera space: a drag may take the view anywhere over it.
  const hallBounds = new THREE.Box3();
  // Fitted frame in camera units, and the guest's zoom/pan over it.
  const fit = { centerX: 0, centerY: 0, halfHeight: 1 };
  const view = { panX: 0, panY: 0, zoom: 1 };
  let size = { height: 1, width: 1 };

  const project = () => {
    const aspect = size.width / size.height;
    const halfHeight = fit.halfHeight / view.zoom;
    // The view's centre stays over the hall: a drag shows any table, never only empty floor.
    view.panX =
      Math.min(hallBounds.max.x, Math.max(hallBounds.min.x, fit.centerX + view.panX)) - fit.centerX;
    view.panY =
      Math.min(hallBounds.max.y, Math.max(hallBounds.min.y, fit.centerY + view.panY)) - fit.centerY;

    const centerX = fit.centerX + view.panX;
    const centerY = fit.centerY + view.panY;

    camera.left = centerX - halfHeight * aspect;
    camera.right = centerX + halfHeight * aspect;
    camera.top = centerY + halfHeight;
    camera.bottom = centerY - halfHeight;
    camera.updateProjectionMatrix();
  };

  /** Pixels to camera units at the current zoom. */
  const unit = () => (2 * fit.halfHeight) / view.zoom / size.height;

  return {
    camera,

    /** Frames the whole hall, or the guest's table with `isFocused`, in a width×height card. */
    fitTo(width: number, height: number, isFocused: boolean) {
      size = { height, width };

      const aspect = width / height;
      const isTurned = aspect < 0.9 && hall.width > hall.length * 1.15;
      // Focus keeps the guest's table in the middle, even by a wall, and only table height.
      const area =
        isFocused && focusPoint
          ? {
              maxX: focusPoint.x + FOCUS_RADIUS,
              maxY: TABLE_HEIGHT + 0.6,
              maxZ: focusPoint.z + FOCUS_RADIUS,
              minX: focusPoint.x - FOCUS_RADIUS,
              minZ: focusPoint.z - FOCUS_RADIUS,
            }
          : { maxX: halfWidth, maxY: VIEW_HEIGHT, maxZ: halfLength, minX: -halfWidth, minZ: -halfLength };

      camera.position.copy(isTurned ? VIEW_SIDE : VIEW).multiplyScalar(cameraDistance);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      bounds.makeEmpty();
      hallBounds.makeEmpty();

      for (const x of [area.minX, area.maxX]) {
        for (const z of [area.minZ, area.maxZ]) {
          for (const y of [0, area.maxY]) {
            bounds.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse));
          }
        }
      }

      for (const x of [-halfWidth, halfWidth]) {
        for (const z of [-halfLength, halfLength]) {
          hallBounds.expandByPoint(
            new THREE.Vector3(x, 0, z).applyMatrix4(camera.matrixWorldInverse),
          );
        }
      }

      fit.centerX = (bounds.min.x + bounds.max.x) / 2;
      fit.centerY = (bounds.min.y + bounds.max.y) / 2;
      fit.halfHeight =
        Math.max((bounds.max.y - bounds.min.y) / 2, (bounds.max.x - bounds.min.x) / 2 / aspect) *
        1.08;
      project();
    },

    /** A drag by (dx, dy) px; with two fingers they also spread by `factor` around (x, y). */
    pinch(dx: number, dy: number, factor: number, x: number, y: number) {
      view.panX -= dx * unit();
      view.panY += dy * unit();
      this.zoomAt(factor, x, y);
    },

    /** Back to the fitted view, without the guest's zoom. */
    resetView() {
      Object.assign(view, { panX: 0, panY: 0, zoom: 1 });
      project();
    },

    /** Zooms by `factor`, keeping the point under (x, y) px of the card in place. */
    zoomAt(factor: number, x: number, y: number) {
      const before = unit();
      const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom * factor));

      view.zoom = zoom;

      const after = unit();

      view.panX += (x - size.width / 2) * (before - after);
      view.panY += (size.height / 2 - y) * (before - after);
      project();
    },
  };
}

export type HallCamera = ReturnType<typeof createHallCamera>;
