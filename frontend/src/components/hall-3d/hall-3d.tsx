"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import * as THREE from "three";
import type { InviteHall } from "@/lib/invite-guest-types";
import styles from "./hall-3d.module.css";
import { createHallCamera } from "./hall-3d-camera";
import { bindHallGestures } from "./hall-3d-gestures";
import { buildHallScene, type Hall3DObject, type Hall3DTable, type HallLabel } from "./hall-3d-scene";
import { DARK_HALL_THEME, type Hall3DTheme } from "./hall-3d-theme";

export type { Hall3DObject, Hall3DTable } from "./hall-3d-scene";

type Hall3DProps = {
  ariaLabel: string;
  className?: string;
  hall: InviteHall;
  /** Stage, dance floor, entrance, bar: landmarks guests find their table by. */
  objects?: Hall3DObject[];
  tables: Hall3DTable[];
  /** Colours: the dark studio look by default, a template's palette in invitations. */
  theme?: Hall3DTheme;
  /** Frame the highlighted table and its neighbours instead of the whole hall. */
  focus?: boolean;
  /** Bump to drop the guest's pinch zoom and go back to the fitted view. */
  frameKey?: number;
};

const LABEL_CLASSES: Record<HallLabel["kind"], string> = {
  landmark: `${styles.label} ${styles.isLandmark}`,
  mine: `${styles.label} ${styles.isHighlighted}`,
  table: styles.label,
};

/**
 * 3D minimal hall at real scale: matte table blocks with chairs on a dark floor
 * under a soft spotlight; the highlighted table pulses with light. Labels are
 * HTML over the canvas. Scene, camera and gestures live in their own modules.
 */
export default function Hall3D({
  ariaLabel,
  className,
  hall,
  objects = [],
  tables,
  theme = DARK_HALL_THEME,
  focus = false,
  frameKey = 0,
}: Hall3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  // Switching focus only moves the camera; the scene is not rebuilt.
  const focusRef = useRef(focus);
  const reframeRef = useRef<(() => void) | null>(null);
  const sceneKey = JSON.stringify({ hall, objects, tables, theme });

  useEffect(() => {
    const mount = mountRef.current;
    const labelLayer = labelsRef.current;

    if (!mount || !labelLayer) {
      return;
    }

    const { hall: room, objects: hallObjects, tables: hallTables, theme: colors } = JSON.parse(
      sceneKey,
    ) as { hall: InviteHall; objects: Hall3DObject[]; tables: Hall3DTable[]; theme: Hall3DTheme };
    const hallScene = buildHallScene({
      hall: room,
      objects: hallObjects,
      tables: hallTables,
      theme: colors,
    });
    const { scene } = hallScene;
    const view = createHallCamera({
      cameraDistance: hallScene.cameraDistance,
      focusPoint: hallScene.focusPoint,
      hall: room,
    });
    const renderer = new THREE.WebGLRenderer({ antialias: true });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Filmic tone mapping greys a light palette out; there the colours must match the page.
    renderer.toneMapping = colors.isLight ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const labels = hallScene.labels.map((label) => {
      const element = document.createElement("span");

      element.className = LABEL_CLASSES[label.kind];
      element.textContent = label.text;

      return { element, point: label.point };
    });

    labelLayer.replaceChildren(...labels.map((label) => label.element));

    const projected = new THREE.Vector3();

    const draw = () => {
      const { clientHeight, clientWidth } = mount;

      for (const label of labels) {
        projected.copy(label.point).project(view.camera);
        label.element.style.transform = `translate(${((projected.x + 1) / 2) * clientWidth}px, ${
          ((1 - projected.y) / 2) * clientHeight
        }px) translate(-50%, -100%)`;
      }

      renderer.render(scene, view.camera);
    };

    const resize = () => {
      const { clientHeight, clientWidth } = mount;

      if (!clientWidth || !clientHeight) {
        return;
      }

      view.fitTo(clientWidth, clientHeight, focusRef.current);
      renderer.setSize(clientWidth, clientHeight);
      draw();
    };

    // A new framing (whole hall / my table) starts from the fitted view.
    reframeRef.current = () => {
      view.resetView();
      resize();
    };

    const unbindGestures = bindHallGestures(mount, view, draw);
    const resizeObserver = new ResizeObserver(resize);

    resizeObserver.observe(mount);
    resize();

    let frameId = 0;
    let isVisible = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startedAt = performance.now();

    // Only the pulsing table moves: a still scene is drawn on demand (gestures, resize).
    const isAnimated = !reducedMotion && hallScene.hasPulse;

    const animate = (now: number) => {
      if (isAnimated) {
        hallScene.setPulse((1 + Math.sin(((now - startedAt) / 1000) * 2.2)) / 2);
      }

      renderer.render(scene, view.camera);
      frameId = isVisible && isAnimated ? window.requestAnimationFrame(animate) : 0;
    };

    // Only spend frames while the card is on screen.
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;

      if (isVisible && !frameId) {
        frameId = window.requestAnimationFrame(animate);
      }
    });

    visibilityObserver.observe(mount);

    return () => {
      reframeRef.current = null;
      unbindGestures();
      window.cancelAnimationFrame(frameId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      labelLayer.replaceChildren();
      hallScene.dispose();
      // dispose() keeps the GPU context until GC: each palette or 2D/3D switch would
      // add one, and past the browser's limit it drops the oldest, maybe a visible map.
      renderer.forceContextLoss();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [sceneKey]);

  useEffect(() => {
    focusRef.current = focus;
    reframeRef.current?.();
  }, [focus, frameKey]);

  return (
    <div
      aria-label={ariaLabel}
      className={[styles.hall, className].filter(Boolean).join(" ")}
      role="img"
      style={
        {
          "--hall-accent": theme.accent,
          "--hall-accent-text": theme.accentText,
          "--hall-background": theme.background,
          "--hall-label": theme.labelBackground,
          "--hall-label-text": theme.labelText,
        } as CSSProperties
      }
    >
      <div className={styles.canvas} ref={mountRef} />
      <div aria-hidden className={styles.labels} ref={labelsRef} />
    </div>
  );
}
