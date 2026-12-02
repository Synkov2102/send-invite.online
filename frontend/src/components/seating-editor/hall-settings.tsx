"use client";

import { useState, type KeyboardEvent } from "react";
import {
  HALL_SHAPE_TEMPLATES,
  HALL_SIZE_LIMITS,
  resizeHall,
  type HallShapeTemplate,
} from "@/lib/hall-layout";
import type { InviteHall } from "@/lib/invite-guest-types";
import styles from "./seating-editor.module.css";

type MetreInputProps = {
  disabled: boolean;
  label: string;
  max: number;
  min: number;
  onCommit: (value: number) => void;
  value: number;
};

/**
 * Metres typed freely and applied on blur or Enter: clamping on every key
 * would turn «1» on the way to «18» into the 5 m minimum.
 */
export function MetreInput({ disabled, label, max, min, onCommit, value }: MetreInputProps) {
  const [text, setText] = useState(String(value));
  const [lastValue, setLastValue] = useState(value);

  // Undo or another change from outside: show the new value.
  if (value !== lastValue) {
    setLastValue(value);
    setText(String(value));
  }

  function commit() {
    const parsed = Number(text.replace(",", "."));

    // Emptied to retype, then left: keep the old size rather than read it as 0.
    if (!text.trim() || !Number.isFinite(parsed)) {
      setText(String(value));
      return;
    }

    const next = Math.round(Math.min(Math.max(parsed, min), max) * 10) / 10;

    setText(String(next));

    if (next !== value) {
      onCommit(next);
    }
  }

  return (
    <label className={styles.field}>
      <span>{label}</span>
      <span className={styles.metreInput}>
        <input
          className={styles.input}
          disabled={disabled}
          inputMode="decimal"
          onBlur={commit}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
          value={text}
        />
        <small>м</small>
      </span>
    </label>
  );
}

type HallSettingsProps = {
  hall: InviteHall;
  isEditingOutline: boolean;
  isReadOnly: boolean;
  onChange: (hall: InviteHall) => void;
  onToggleEditOutline: () => void;
};

/** Plan size in metres and the hall's shape: a template to start, then corners on the plan. */
export function HallSettings({
  hall,
  isEditingOutline,
  isReadOnly,
  onChange,
  onToggleEditOutline,
}: HallSettingsProps) {
  return (
    <section className={styles.hallSettings} aria-label="Размер и форма зала">
      <div className={styles.fieldRow}>
        <MetreInput
          disabled={isReadOnly}
          label="Ширина"
          max={HALL_SIZE_LIMITS.max}
          min={HALL_SIZE_LIMITS.min}
          onCommit={(width) => onChange(resizeHall(hall, width, hall.length))}
          value={hall.width}
        />
        <MetreInput
          disabled={isReadOnly}
          label="Длина"
          max={HALL_SIZE_LIMITS.max}
          min={HALL_SIZE_LIMITS.min}
          onCommit={(length) => onChange(resizeHall(hall, hall.width, length))}
          value={hall.length}
        />
      </div>

      <div className={styles.field}>
        <span>Форма</span>
        <div className={styles.shapeSwitch} role="group" aria-label="Шаблон формы зала">
          {(["rect", "l", "u"] as HallShapeTemplate[]).map((template) => (
            <button
              disabled={isReadOnly}
              key={template}
              onClick={() => {
                const outline = HALL_SHAPE_TEMPLATES[template].outline(hall);

                onChange(
                  outline ? { ...hall, outline } : { length: hall.length, width: hall.width },
                );
              }}
              title={
                template === "rect"
                  ? "Весь план — зал"
                  : `Начать с формы «${HALL_SHAPE_TEMPLATES[template].label}»`
              }
              type="button"
            >
              {HALL_SHAPE_TEMPLATES[template].label}
            </button>
          ))}
        </div>
      </div>

      {isReadOnly ? null : (
        <button
          aria-pressed={isEditingOutline}
          className={`${styles.toolButton} ${isEditingOutline ? styles.isOn : ""}`}
          onClick={onToggleEditOutline}
          type="button"
        >
          {isEditingOutline ? "Готово" : "Тянуть углы на схеме"}
        </button>
      )}
      {isEditingOutline ? (
        <p className={styles.muted}>
          Тяните углы — стены выравниваются по соседним углам, с Shift — свободно. Плюсик на стене
          добавляет угол, двойной клик по углу убирает его.
        </p>
      ) : null}
    </section>
  );
}
