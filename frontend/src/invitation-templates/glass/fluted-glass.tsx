"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./template.module.css";

type GlassProps = { flower: "tulip" | "iris" } | { flower?: never; src: string; alt: string };

export function FlutedGlass(props: GlassProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const { flower } = props;
  const src = flower ? `/images/glass-flower-${flower}.webp` : props.src;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    const context = canvas.getContext("2d", { alpha: false });
    if (!view || !context) return;

    const image = photo.current ?? new view.Image();
    const reduced = view.matchMedia("(prefers-reduced-motion: reduce)");
    const isTulip = flower === "tulip";
    const hero = isTulip ? canvas.closest('[data-invite-section="hero"]') : null;
    let visible = false;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let x = 0;
    let y = 0;

    function schedule() {
      if (visible && !frame && image.naturalWidth) frame = requestAnimationFrame(draw);
    }

    function onScroll() {
      if (!reduced.matches) schedule();
    }

    function draw() {
      frame = 0;
      if (!canvas || !context || !view || !visible) return;
      const rect = canvas.getBoundingClientRect();
      const width = Math.min(1024, Math.round(rect.width * view.devicePixelRatio));
      const height = Math.round((width * rect.height) / rect.width);
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const progress = hero
        ? Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / view.innerHeight))
        : Math.max(-1, Math.min(1, 1 - (2 * rect.top + rect.height) / view.innerHeight));
      const targetX = reduced.matches ? 0 : pointerX * 0.035 + progress * 0.025;
      const verticalShift = pointerY * 0.018 + progress * 0.065;
      const targetY = reduced.matches
        ? 0
        : isTulip
          ? Math.max(-0.035, verticalShift * 0.65)
          : verticalShift;
      x += (targetX - x) * 0.16;
      y += (targetY - y) * 0.16;
      if (reduced.matches) {
        x = 0;
        y = 0;
      }

      if (!flower) {
        drawLens(context, image, width, height, x, y);
      } else {
        drawFlower(context, image, width, height, x, y, isTulip);
      }
      if (!canvas.hasAttribute("data-ready")) canvas.setAttribute("data-ready", "");
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.0003) schedule();
    }

    function follow(event: PointerEvent) {
      if (!visible || reduced.matches || event.pointerType !== "mouse" || !view) return;
      pointerX = (event.clientX / view.innerWidth) * 2 - 1;
      pointerY = (event.clientY / view.innerHeight) * 2 - 1;
      schedule();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(canvas);
    const resize = new ResizeObserver(schedule);
    resize.observe(canvas);
    image.addEventListener("load", schedule);
    if (flower) image.src = src;
    doc.addEventListener("scroll", onScroll, true);
    doc.addEventListener("pointermove", follow);
    reduced.addEventListener("change", schedule);
    return () => {
      image.removeEventListener("load", schedule);
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      doc.removeEventListener("scroll", onScroll, true);
      doc.removeEventListener("pointermove", follow);
      reduced.removeEventListener("change", schedule);
    };
  }, [flower, src]);

  if (!flower) {
    return (
      <>
        <Image
          ref={photo}
          alt={props.alt}
          fill
          loading="eager"
          sizes="(max-width: 600px) 100vw, 600px"
          src={src}
          unoptimized
        />
        <canvas key={src} ref={ref} className={styles.photoGlass} aria-hidden="true" />
      </>
    );
  }

  return (
    <div className={flower === "tulip" ? styles.flower : styles.flowerDetail} aria-hidden="true">
      {flower === "tulip" && (
        <Image src="/images/glass-flower-first-frame.webp" alt="" fill preload unoptimized />
      )}
      <canvas ref={ref} />
    </div>
  );
}

function refraction(column: number, pitch: number) {
  const phase = (((column + 0.5) / pitch) % 1) * 2 - 1;
  return { phase, bend: phase / Math.sqrt(1.15 - phase * phase) };
}

function drawLens(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  x: number,
  y: number,
) {
  // Magnify the lower corner around the same optical centre as the CSS clip.
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const zoom = 1.24;
  const cropX = (image.naturalWidth * scale - width) / 2;
  const cropY = (image.naturalHeight * scale - height) / 2;
  const anchorX = width * (0.07 + x * 2);
  const anchorY = height * (0.86 + y);
  context.fillStyle = "black";
  context.fillRect(0, 0, width, height);
  context.drawImage(
    image,
    -cropX * zoom - Math.max(0, anchorX) * (zoom - 1),
    -cropY * zoom - anchorY * (zoom - 1),
    image.naturalWidth * scale * zoom,
    image.naturalHeight * scale * zoom,
  );
}

function drawFlower(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  x: number,
  y: number,
  isTulip: boolean,
) {
  context.fillStyle = "black";
  context.fillRect(0, 0, width, height);
  const scale = isTulip ? 0.92 : 0.85;
  if (!isTulip) {
    // The iris comes into focus at its centre, with ripples towards the outer petals.
    for (let row = 0; row < height; row++) {
      const t = row / height;
      const strength = Math.min(1, Math.abs(t - 0.5) * 3);
      const ripple = Math.sin((t * 13 + y) * 2 * Math.PI) * strength;
      const v = (t - 0.5 - y + ripple * 0.018) / scale + 0.5;
      if (v < 0 || v >= 1) continue;
      context.drawImage(
        image,
        0,
        v * image.height,
        image.width,
        image.height / height,
        (0.075 + x + ripple * 0.022) * width,
        row,
        scale * width,
        1,
      );
    }
    return;
  }
  const pitch = width / 26;
  const edge = Math.round(pitch * 16);
  // The clear side and the ribs share a single moving flower.
  context.save();
  context.beginPath();
  context.rect(edge, 0, width - edge, height);
  context.clip();
  context.drawImage(image, (0.04 + x) * width, y * height, scale * width, 1.035 * height);
  context.restore();
  // Each cylindrical rib samples a wider strip of petals, bending most at its edges.
  for (let column = 0; column < edge; column++) {
    const { phase, bend } = refraction(column, pitch);
    const u = (column / width - 0.5 - x + ((bend * pitch) / width) * 0.52) / scale + 0.5;
    if (u < 0 || u >= 1) continue;
    const offset = y + phase * phase * 0.012;
    context.drawImage(
      image,
      u * image.width,
      0,
      image.width / width,
      image.height,
      column,
      offset * height,
      1,
      1.035 * height,
    );
  }
  for (let i = 0; i < 16; i++) {
    const left = i * pitch;
    const sheen = context.createLinearGradient(left, 0, left + pitch, 0);
    sheen.addColorStop(0, "#080a1236");
    sheen.addColorStop(0.12, "#ffffff1c");
    sheen.addColorStop(0.58, "#ffffff03");
    sheen.addColorStop(0.96, "#12182225");
    sheen.addColorStop(1, "#ffffff66");
    context.fillStyle = sheen;
    context.fillRect(left, 0, pitch, height);
  }
}
