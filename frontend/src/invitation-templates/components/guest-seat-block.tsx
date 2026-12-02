"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  cssColorToHex,
  getBackdropColor,
  getHall3DTheme,
  getReadableInk,
  type Hall3DTheme,
} from "@/components/hall-3d/hall-3d-theme";
import { getHallObjectLabel, normalizeSeating } from "@/lib/hall-layout";
import { getGuestPersonLabel, type PersonalInviteGuest } from "@/lib/invite-guest-types";
import { useInviteGuest } from "./guest-context";
import styles from "./guest-seat-block.module.css";

// three.js loads only for guests who have a seat on a planned hall.
const Hall3D = dynamic(() => import("@/components/hall-3d"), {
  // Same size and colour as the scene, so nothing jumps while it loads.
  loading: () => <div className={styles.mapPlaceholder} />,
  ssr: false,
});

/** 3D hall: every table carries its name, the guest's own one pulses with light. */
function HallMiniMap({
  hall,
  hallSize,
  objects,
  startFocused,
  theme,
}: Readonly<{
  hall: NonNullable<PersonalInviteGuest["hall"]>;
  hallSize: PersonalInviteGuest["hallSize"];
  objects: PersonalInviteGuest["hallObjects"];
  /** Phones open close to the guest's table: the whole hall there is a row of dots. */
  startFocused: boolean;
  theme: Hall3DTheme;
}>) {
  const [isFocused, setIsFocused] = useState(startFocused);
  // Pressing either button again also undoes a pinch zoom.
  const [frameKey, setFrameKey] = useState(0);
  const frame = (focus: boolean) => {
    setIsFocused(focus);
    setFrameKey((key) => key + 1);
  };

  // Same conversion as the planner: old plans in percent become metres.
  const plan = normalizeSeating({
    hall: hallSize,
    objects: (objects ?? []).map((object, index) => ({ ...object, id: `o${index}` })),
    tables: hall.map((table, index) => ({ ...table, id: `t${index}`, name: table.name ?? "" })),
  });

  return (
    <figure className={styles.map}>
      <div aria-label="Масштаб схемы" className={styles.zoom} role="group">
        <button aria-pressed={isFocused} onClick={() => frame(true)} type="button">
          Мой стол
        </button>
        <button aria-pressed={!isFocused} onClick={() => frame(false)} type="button">
          Весь зал
        </button>
      </div>
      <Hall3D
        ariaLabel="Схема зала, ваш стол светится"
        className={styles.scene}
        focus={isFocused}
        frameKey={frameKey}
        hall={plan.hall}
        objects={plan.objects.map((object) => ({
          ...object,
          label: getHallObjectLabel(object),
        }))}
        tables={plan.tables.map((table) => ({
          ...table,
          isHighlighted: table.isMine,
          label: table.isMine
            ? [table.name, "ваш"].filter(Boolean).join(" · ")
            : table.name || undefined,
          x: table.x ?? 0,
          y: table.y ?? 0,
        }))}
        theme={theme}
      />
      <figcaption className={styles.hint}>Двигайте схему пальцем вбок, приближайте двумя</figcaption>
    </figure>
  );
}

type InvitationGuestSeatProps = Readonly<{
  className?: string;
}>;

/**
 * «Ваш стол» on a personal link once the couple turns seating on: a section of
 * its own after the greeting, in the template's fonts and palette.
 */
export function InvitationGuestSeat({ className }: InvitationGuestSeatProps) {
  const context = useInviteGuest();
  const seats = context?.guest.seats ?? [];
  const sectionRef = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<Hall3DTheme | null>(null);
  const [ink, setInk] = useState<string | null>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const palette = context?.palette ?? null;
  const hasMap = Boolean(context?.guest.hall?.some((table) => table.isMine));

  // Templates paint their palette on different layers (a dark frame around light
  // paper…), so the scene takes the colours actually around it: the backdrop and
  // the text, with the palette's accent for the guest's table.
  useEffect(() => {
    const section = sectionRef.current;

    if (!section) {
      return;
    }

    const measure = () => {
      const backdrop = getBackdropColor(section);
      // The parent's colour: the section's own may already be our override.
      const text = cssColorToHex(getComputedStyle(section.parentElement ?? section).color);
      const readable = backdrop && text ? getReadableInk(backdrop, text) : null;

      // Only override when the template's own text colour would not read here.
      setInk(readable && readable !== text ? readable : null);
      // The window the block lives in: the editor's phone preview is an iframe.
      setIsNarrow(
        (section.ownerDocument.defaultView ?? window).matchMedia("(max-width: 640px)").matches,
      );

      if (hasMap) {
        setTheme(
          getHall3DTheme(
            backdrop && readable && palette
              ? { ...palette, background: backdrop, ink: readable, surface: backdrop }
              : palette,
          ),
        );
      }
    };

    // Measured again each time it scrolls into view: on first paint a template's
    // stylesheet may still be loading and the colours are not its own yet.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        measure();
      }
    });

    measure();
    observer.observe(section);

    return () => observer.disconnect();
    // seats: the section mounts only once the guest has a seat.
  }, [hasMap, palette, seats.length]);

  if (!context || seats.length === 0) {
    return null;
  }

  const { people } = context.guest;
  const tableNames = [...new Set(seats.map((seat) => seat.tableName))];
  const everyoneTogether = tableNames.length === 1 && seats.length === people.length;

  return (
    <section
      ref={sectionRef}
      aria-label="Ваше место"
      className={[styles.seat, className].filter(Boolean).join(" ")}
      data-guest-seat
      data-invite-section="seating"
      style={ink ? { color: ink } : undefined}
    >
      <span className={styles.label}>{people.length > 1 ? "Ваш стол" : "Ваше место"}</span>
      {everyoneTogether ? (
        <strong className={styles.table}>{tableNames[0]}</strong>
      ) : (
        <ul className={styles.list}>
          {seats.map((seat) => {
            const personIndex = people.findIndex((person) => person.id === seat.personId);
            const name = getGuestPersonLabel(people[personIndex]?.name ?? "", personIndex);

            return (
              <li key={seat.personId}>
                <span>{name}</span>
                <strong>{seat.tableName}</strong>
              </li>
            );
          })}
        </ul>
      )}
      {hasMap && !theme ? <div className={styles.mapPlaceholder} /> : null}
      {hasMap && theme && context.guest.hall ? (
        <HallMiniMap
          hall={context.guest.hall}
          hallSize={context.guest.hallSize}
          objects={context.guest.hallObjects}
          startFocused={isNarrow}
          theme={theme}
        />
      ) : null}
    </section>
  );
}
