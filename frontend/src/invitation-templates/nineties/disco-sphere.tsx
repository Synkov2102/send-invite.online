"use client";

import { useEffect, useRef } from "react";

/*
 * Вращающийся зеркальный шар поверх снимка: цепочка и крепление остаются с фотографии,
 * сфера рисуется плитками на canvas. Цвет плитки — то, что она отражает: тёплую лампу,
 * холодное окно или полумрак зала; плитка, поймавшая луч, вспыхивает белым.
 */

type Vector = readonly [number, number, number];
type Tile = { lat0: number; lat1: number; lon0: number; lon1: number; shade: number };

const rows = 30;
const equatorTiles = 62;
/* Шар висит выше глаз: смотрим чуть снизу. */
const tilt = 0.22;
const speed = 0.32;
const gap = 0.12;

function normalize([x, y, z]: Vector): Vector {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/* Источники, которые ловят плитки: вспышки — белые блики, лампа и окно — тёплые и холодные пятна. */
const flashes = [
  normalize([-0.35, 0.55, 0.75]),
  normalize([0.45, 0.3, 0.84]),
  normalize([-0.1, -0.45, 0.89]),
  normalize([0.25, -0.15, 0.95]),
  normalize([-0.6, -0.1, 0.8]),
];
const warmLamp = normalize([-0.55, 0.25, 0.8]);
const coolWindow = normalize([0.6, 0.05, 0.8]);

function buildTiles() {
  const tiles: Tile[] = [];
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let row = 0; row < rows; row += 1) {
    const lat0 = -Math.PI / 2 + (row / rows) * Math.PI;
    const lat1 = -Math.PI / 2 + ((row + 1) / rows) * Math.PI;
    const count = Math.max(6, Math.round(equatorTiles * Math.cos((lat0 + lat1) / 2)));

    for (let index = 0; index < count; index += 1) {
      tiles.push({
        lat0,
        lat1,
        lon0: (index / count) * Math.PI * 2,
        lon1: ((index + 1) / count) * Math.PI * 2,
        shade: random() * 2 - 1,
      });
    }
  }

  return tiles;
}

function project(lat: number, lon: number): Vector {
  const cosLat = Math.cos(lat);
  const x = cosLat * Math.sin(lon);
  const y = Math.sin(lat);
  const z = cosLat * Math.cos(lon);

  return [x, y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)];
}

function dot(a: Vector, b: Vector) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function drawSphere(context: CanvasRenderingContext2D, size: number, tiles: Tile[], angle: number) {
  const radius = size / 2;
  context.clearRect(0, 0, size, size);
  context.fillStyle = "#3b3b40";
  context.beginPath();
  context.arc(radius, radius, radius, 0, Math.PI * 2);
  context.fill();

  for (const tile of tiles) {
    const latPad = (tile.lat1 - tile.lat0) * gap;
    const lonPad = (tile.lon1 - tile.lon0) * gap;
    const lat0 = tile.lat0 + latPad;
    const lat1 = tile.lat1 - latPad;
    const lon0 = tile.lon0 + lonPad + angle;
    const lon1 = tile.lon1 - lonPad + angle;
    const normal = project((tile.lat0 + tile.lat1) / 2, (tile.lon0 + tile.lon1) / 2 + angle);

    if (normal[2] <= 0.04) {
      continue;
    }

    // Что отражает плитка: луч от глаза зрителя, отражённый от её нормали.
    const reflected: Vector = [
      2 * normal[2] * normal[0],
      2 * normal[2] * normal[1],
      2 * normal[2] * normal[2] - 1,
    ];
    const warm = Math.exp((dot(reflected, warmLamp) - 1) * 3.2);
    const cool = Math.exp((dot(reflected, coolWindow) - 1) * 3);
    const flash = flashes.reduce((sum, light) => sum + Math.max(0, dot(reflected, light)) ** 70, 0);
    const rim = 0.5 + 0.5 * normal[2] ** 0.4;
    // Светлые и тёмные углы зала: полосы плывут по шару вместе с вращением.
    const room = 0.5 + 0.5 * Math.sin(reflected[0] * 5 + 1.3) * Math.cos(reflected[1] * 4 - 0.4);
    const base = (70 + 165 * room + 30 * reflected[1] + 45 * tile.shade) * rim;
    const glow = 255 * Math.min(1, flash * 1.8);
    const red = base * (1 + 0.65 * warm - 0.3 * cool) + glow;
    const green = base * (1 + 0.25 * warm + 0.08 * cool) + glow;
    const blue = base * (1 - 0.45 * warm + 0.55 * cool) + glow;
    const corners = [
      project(lat0, lon0),
      project(lat0, lon1),
      project(lat1, lon1),
      project(lat1, lon0),
    ];

    context.fillStyle = `rgb(${Math.min(255, red) | 0} ${Math.min(255, green) | 0} ${Math.min(255, blue) | 0})`;
    context.beginPath();
    corners.forEach(([x, y], index) => {
      const pointX = radius + x * radius;
      const pointY = radius - y * radius;

      if (index === 0) {
        context.moveTo(pointX, pointY);
      } else {
        context.lineTo(pointX, pointY);
      }
    });
    context.fill();
  }
}

export function DiscoSphere({ className }: Readonly<{ className: string }>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    const tiles = buildTiles();
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;
    let lastTime = 0;
    let angle = 0.6;
    let visible = false;

    const draw = () => drawSphere(context, canvas.width, tiles, angle);
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);

      // 30 кадров в секунду хватает: плитки движутся медленно.
      if (time - lastTime < 33) {
        return;
      }

      angle += (lastTime ? time - lastTime : 33) * 0.001 * speed;
      lastTime = time;
      draw();
    };
    const update = () => {
      cancelAnimationFrame(frame);
      lastTime = 0;

      if (visible && motion.matches && !document.hidden) {
        frame = requestAnimationFrame(tick);
      }
    };
    const resize = () => {
      const size = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));

      if (size > 0 && size !== canvas.width) {
        canvas.width = size;
        canvas.height = size;
      }

      draw();
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });

    resize();
    resizeObserver.observe(canvas);
    intersectionObserver.observe(canvas);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return <canvas aria-hidden className={className} ref={canvasRef} />;
}
