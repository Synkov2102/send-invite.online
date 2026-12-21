"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./template.module.css";

// The clear centre stays on the portrait. Only the curved outer bevel refracts the photo.
function drawBevel(
  ctx: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  w: number,
  h: number,
  shift: number,
  phase: number,
) {
  const scale = 1.12 * Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
  const width = photo.naturalWidth * scale;
  const height = photo.naturalHeight * scale;
  const cx = w * (0.53 + 0.035 * Math.sin(phase));
  const cy = h * (0.43 + 0.027 * Math.cos(phase));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(w * 0.51, h * 0.64);
  const zoom = 1.065 + 0.012 * Math.cos(phase);
  ctx.save();
  ctx.scale(zoom / (w * 0.51), zoom / (h * 0.64));
  const top = (h * 1.12 - height) * 0.42 - h * 0.06 + shift;
  ctx.drawImage(photo, (w - width) / 2 - cx, top - cy, width, height);
  ctx.restore();

  const mask = ctx.createRadialGradient(0, 0, 0.79, 0, 0, 1.06);
  mask.addColorStop(0, "transparent");
  mask.addColorStop(0.51, "black");
  mask.addColorStop(0.72, "black");
  mask.addColorStop(1, "transparent");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = mask;
  ctx.fillRect(-1.4, -1.2, 2.8, 2.4);
  ctx.globalCompositeOperation = "source-over";
  const sheen = ctx.createRadialGradient(0, 0, 0.79, 0, 0, 1.06);
  sheen.addColorStop(0, "#ffffff00");
  sheen.addColorStop(0.14, "#fff7ea19");
  sheen.addColorStop(0.46, "#c8dfeb08");
  sheen.addColorStop(0.66, "#ffffff42");
  sheen.addColorStop(0.72, "#ffffffa0");
  sheen.addColorStop(0.74, "#0c112442");
  sheen.addColorStop(1, "#ffffff00");
  ctx.fillStyle = sheen;
  ctx.fillRect(-1.4, -1.2, 2.8, 2.4);
  const pulse = Math.max(0, Math.sin(phase * 1.5)) ** 8;
  if (pulse > 0.01) {
    const angle = Math.PI + 0.38 + Math.cos(phase * 1.5) * 0.32;
    const x = Math.cos(angle) * 0.984;
    const y = Math.sin(angle) * 0.984;
    const reflection = ctx.createRadialGradient(x, y, 0, x, y, 0.18);
    reflection.addColorStop(0, "#fff");
    reflection.addColorStop(0.25, "#fff8e990");
    reflection.addColorStop(1, "transparent");
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = reflection;
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    ctx.arc(0, 0, 0.984, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function CrystalPortrait({ src, names }: { src: string; names: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const photo = imageRef.current;
    const view = canvas?.ownerDocument.defaultView;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !photo || !view || !ctx) return;
    const reduced = view.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;
    let drift = 0;
    const draw = (now: number) => {
      frame = 0;
      if (!visible || !photo.naturalWidth || !photo.naturalHeight) return;
      const rect = canvas.getBoundingClientRect();
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(view.devicePixelRatio, 2, 2000 / w);
      const width = Math.round(w * dpr),
        height = Math.round(h * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = reduced.matches ? 0 : now / 1000;
      const progress = Math.max(
        0,
        Math.min(1, (view.innerHeight - rect.top) / Math.min(h, view.innerHeight)),
      );
      drift = reduced.matches ? 0 : drift + (progress - 0.5 - drift) * 0.1;
      const shift = drift * photo.clientHeight * 0.11;
      photo.style.transform = `translateY(${shift.toFixed(2)}px) scale(1.12)`;
      drawBevel(ctx, photo, w, h, shift, t * 0.58 + drift);
      if (!reduced.matches) frame = view.requestAnimationFrame(draw);
    };
    const schedule = () => {
      if (visible && !frame) frame = view.requestAnimationFrame(draw);
    };
    const observer = new view.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(canvas);
    const resize = new view.ResizeObserver(schedule);
    resize.observe(canvas);
    photo.addEventListener("load", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      view.cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      photo.removeEventListener("load", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, [src]);
  return (
    <section className={styles.finale} data-invite-section="portrait">
      <figure className={styles.portrait}>
        <Image
          ref={imageRef}
          alt={names}
          src={src}
          fill
          sizes="(max-width:759px) 100vw, 68vw"
          unoptimized={src.startsWith("data:") || src.startsWith("/api/")}
        />
        <canvas aria-hidden="true" className={styles.bevel} ref={canvasRef} />
      </figure>
      <div className={styles.signoff} data-reveal>
        <p>С любовью,</p>
        <h2>{names}</h2>
      </div>
    </section>
  );
}
