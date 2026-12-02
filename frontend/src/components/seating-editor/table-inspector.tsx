"use client";

import { Copy, RotateCcw, RotateCw, Trash2, X } from "lucide-react";
import { clampTableSize, getTableSize, HALL_OBJECT_PRESETS } from "@/lib/hall-layout";
import {
  INVITE_GUEST_LIMITS,
  type InviteHall,
  type InviteHallObject,
  type InviteTable,
  type InviteTableShape,
} from "@/lib/invite-guest-types";
import { useState, type ReactNode } from "react";
import { HallSettings, MetreInput } from "./hall-settings";
import type { PlannerPerson } from "./seating-people";
import { pluralizeRu } from "@/lib/pluralize-ru";
import styles from "./seating-editor.module.css";

export const TABLE_SHAPES: Array<[InviteTableShape, string]> = [
  ["round", "Круглый"],
  ["square", "Квадратный"],
  ["rect", "Прямоугольный"],
];

type SeatedPerson = PlannerPerson & { color: string };

type TableInspectorProps = {
  isReadOnly: boolean;
  onChangeShape: (shape: InviteTableShape) => void;
  onClose: () => void;
  /** Absent at the hall's limit: the copy button is then off. */
  onDuplicate?: () => void;
  onRemove: () => void;
  onResetLength: () => void;
  onRotate: (degrees: number) => void;
  onUnseat: (personId: string) => void;
  onUpdate: (update: Partial<InviteTable>, key: string) => void;
  seated: SeatedPerson[];
  table: InviteTable;
};

/**
 * The name is saved as it is typed, but never empty: a cleared field (on the way
 * to a new name) keeps the old one in the plan, so autosave never sends a blank.
 */
function TableNameInput({
  disabled,
  onCommit,
  value,
}: Readonly<{ disabled: boolean; onCommit: (name: string) => void; value: string }>) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // Another table picked, or undo: show its name.
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  return (
    <input
      className={styles.input}
      disabled={disabled}
      maxLength={INVITE_GUEST_LIMITS.tableName}
      onBlur={() => {
        if (!text.trim()) {
          setText(value);
        }
      }}
      onChange={(event) => {
        const next = event.target.value;

        setText(next);

        if (next.trim()) {
          setLastValue(next);
          onCommit(next);
        }
      }}
      value={text}
    />
  );
}

/** Panel title with a close button. */
function InspectorTitle({
  children,
  closeLabel,
  onClose,
}: Readonly<{ children: ReactNode; closeLabel: string; onClose: () => void }>) {
  return (
    <div className={styles.inspectorTitle}>
      <h2>{children}</h2>
      <span className={styles.spacer} />
      <button aria-label={closeLabel} className={styles.iconButton} onClick={onClose} type="button">
        <X aria-hidden size={15} />
      </button>
    </div>
  );
}

/** Turn by 15° either way, the current angle between the buttons. */
function RotateControl({
  degrees,
  disabled,
  onRotate,
}: Readonly<{ degrees: number; disabled: boolean; onRotate: (degrees: number) => void }>) {
  return (
    <div className={styles.shapeSwitch} role="group" aria-label="Поворот">
      <button
        aria-label="Повернуть на 15° влево"
        disabled={disabled}
        onClick={() => onRotate(-15)}
        type="button"
      >
        <RotateCcw aria-hidden size={14} />
      </button>
      <button disabled title="Угол поворота" type="button">
        {degrees}°
      </button>
      <button
        aria-label="Повернуть на 15° вправо"
        disabled={disabled}
        onClick={() => onRotate(15)}
        type="button"
      >
        <RotateCw aria-hidden size={14} />
      </button>
    </div>
  );
}

function ItemActions({
  onDuplicate,
  onRemove,
}: Readonly<{ onDuplicate?: () => void; onRemove: () => void }>) {
  return (
    <div className={styles.inspectorActions}>
      <button
        className={styles.toolButton}
        disabled={!onDuplicate}
        onClick={onDuplicate}
        title={onDuplicate ? undefined : "Достигнут предел для зала"}
        type="button"
      >
        <Copy aria-hidden size={14} />
        Копия
      </button>
      <button className={`${styles.toolButton} ${styles.danger}`} onClick={onRemove} type="button">
        <Trash2 aria-hidden size={14} />
        Удалить
      </button>
    </div>
  );
}

export function TableInspector({
  isReadOnly,
  onChangeShape,
  onClose,
  onDuplicate,
  onRemove,
  onResetLength,
  onRotate,
  onUnseat,
  onUpdate,
  seated,
  table,
}: TableInspectorProps) {
  const shape = table.shape ?? "round";
  const free = Math.max(table.capacity - seated.length, 0);

  return (
    <aside className={`${styles.panel} ${styles.inspector}`} aria-label={`Стол: ${table.name}`}>
      <InspectorTitle closeLabel="Закрыть настройки стола" onClose={onClose}>
        Стол
      </InspectorTitle>

      <label className={styles.field}>
        <span>Название</span>
        <TableNameInput
          disabled={isReadOnly}
          onCommit={(name) => onUpdate({ name }, `name:${table.id}`)}
          value={table.name}
        />
      </label>

      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span>Мест</span>
          <input
            className={styles.input}
            disabled={isReadOnly}
            max={INVITE_GUEST_LIMITS.tableCapacityMax}
            min={1}
            onChange={(event) => {
              const capacity = Math.round(Number(event.target.value));

              if (capacity >= 1 && capacity <= INVITE_GUEST_LIMITS.tableCapacityMax) {
                onUpdate({ capacity }, `capacity:${table.id}`);
              }
            }}
            type="number"
            value={table.capacity}
          />
        </label>
        <div className={styles.field}>
          <span>Поворот</span>
          {shape === "round" ? (
            <p className={styles.muted}>Круглому не нужен</p>
          ) : (
            <RotateControl
              degrees={table.rotation ?? 0}
              disabled={isReadOnly}
              onRotate={onRotate}
            />
          )}
        </div>
      </div>

      <div className={styles.field}>
        <span>Форма</span>
        <div className={styles.shapeSwitch} role="group" aria-label="Форма стола">
          {TABLE_SHAPES.map(([value, label]) => (
            <button
              aria-pressed={shape === value}
              className={shape === value ? styles.isActiveView : ""}
              disabled={isReadOnly}
              key={value}
              onClick={() => onChangeShape(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <MetreInput
          disabled={isReadOnly}
          label={shape === "round" ? "Диаметр" : shape === "square" ? "Сторона" : "Длина"}
          max={clampTableSize(shape, Infinity)}
          min={clampTableSize(shape, 0)}
          onCommit={(size) => onUpdate({ size }, `size:${table.id}`)}
          value={getTableSize(table).width}
        />
        {table.size && !isReadOnly ? (
          <button className={styles.toolButton} onClick={onResetLength} type="button">
            Размер по числу мест
          </button>
        ) : null}
      </div>

      <div className={styles.field}>
        <span>
          За столом {seated.length} из {table.capacity}
        </span>
        {seated.length === 0 ? (
          <p className={styles.muted}>
            Пока никого. Перетащите гостей на стол или выберите их в списке и нажмите на стол.
          </p>
        ) : (
          <ul className={styles.seatList}>
            {seated.map((person) => (
              <li key={person.id}>
                <i aria-hidden className={styles.dot} style={{ background: person.color }} />
                <span>{person.label}</span>
                {isReadOnly ? null : (
                  <button
                    aria-label={`Убрать ${person.label} из-за стола`}
                    className={styles.iconButton}
                    onClick={() => onUnseat(person.id)}
                    type="button"
                  >
                    <X aria-hidden size={13} />
                  </button>
                )}
              </li>
            ))}
            {free > 0 ? (
              <li className={styles.isFree}>
                <span>
                  Свободно {free} {pluralizeRu(free, ["место", "места", "мест"])}
                </span>
              </li>
            ) : null}
          </ul>
        )}
        {seated.length > table.capacity ? (
          <p className={styles.overNote}>
            Гостей больше, чем мест: добавьте места или пересадите кого-то.
          </p>
        ) : null}
      </div>

      {isReadOnly ? null : <ItemActions onDuplicate={onDuplicate} onRemove={onRemove} />}
    </aside>
  );
}

type HallSummaryProps = {
  hall: InviteHall;
  isEditingOutline: boolean;
  isReadOnly: boolean;
  onChangeHall: (hall: InviteHall) => void;
  onToggleEditOutline: () => void;
  onSelectTable: (tableId: string) => void;
  overfull: InviteTable[];
  seatCount: number;
  seatedCount: number;
  tableCount: number;
  totalPeople: number;
};

/** Right panel when no table is picked: the hall at a glance and the shortcuts. */
export function HallSummary({
  hall,
  isEditingOutline,
  isReadOnly,
  onChangeHall,
  onToggleEditOutline,
  onSelectTable,
  overfull,
  seatCount,
  seatedCount,
  tableCount,
  totalPeople,
}: HallSummaryProps) {
  return (
    <aside className={`${styles.panel} ${styles.inspector}`} aria-label="Сводка по залу">
      <div className={styles.inspectorTitle}>
        <h2>Зал</h2>
      </div>
      <HallSettings
        hall={hall}
        isEditingOutline={isEditingOutline}
        isReadOnly={isReadOnly}
        onChange={onChangeHall}
        onToggleEditOutline={onToggleEditOutline}
      />
      <div className={styles.summary}>
        <div>
          <span>Столов</span>
          <strong>{tableCount}</strong>
        </div>
        <div>
          <span>Мест</span>
          <strong>{seatCount}</strong>
        </div>
        <div>
          <span>Рассажено</span>
          <strong>
            {seatedCount}/{totalPeople}
          </strong>
        </div>
        <div>
          <span>Без места</span>
          <strong>{totalPeople - seatedCount}</strong>
        </div>
      </div>
      {seatCount < totalPeople ? (
        <p className={styles.overNote}>Мест на {totalPeople - seatCount} меньше, чем гостей.</p>
      ) : null}
      {overfull.length > 0 ? (
        <div className={styles.field}>
          <span>Переполнены</span>
          <ul className={styles.overList}>
            {overfull.map((table) => (
              <li key={table.id}>
                <button onClick={() => onSelectTable(table.id)} type="button">
                  {table.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className={styles.muted}>Нажмите на стол, чтобы поменять его и увидеть, кто за ним.</p>
      <dl className={styles.shortcuts}>
        <dt>Ctrl Z</dt>
        <dd>отменить</dd>
        <dt>Ctrl Shift Z</dt>
        <dd>вернуть</dd>
        <dt>← ↑ → ↓</dt>
        <dd>сдвинуть выбранное, с Shift — сильнее</dd>
        <dt>R</dt>
        <dd>повернуть на 15°</dd>
        <dt>Ctrl D</dt>
        <dd>копия стола или объекта</dd>
        <dt>Delete</dt>
        <dd>удалить выбранное</dd>
        <dt>+ −</dt>
        <dd>масштаб зала</dd>
        <dt>Esc</dt>
        <dd>снять выбор</dd>
      </dl>
    </aside>
  );
}

type ObjectInspectorProps = {
  isReadOnly: boolean;
  object: InviteHallObject;
  onClose: () => void;
  /** Absent at the hall's limit: the copy button is then off. */
  onDuplicate?: () => void;
  onRemove: () => void;
  onRotate: (degrees: number) => void;
  onUpdate: (update: Partial<InviteHallObject>, key: string) => void;
};

/** Right panel for a picked landmark: caption, turn, copy and delete. */
export function ObjectInspector({
  isReadOnly,
  object,
  onClose,
  onDuplicate,
  onRemove,
  onRotate,
  onUpdate,
}: ObjectInspectorProps) {
  const preset = HALL_OBJECT_PRESETS[object.kind];

  return (
    <aside className={`${styles.panel} ${styles.inspector}`} aria-label={`Объект: ${preset.label}`}>
      <InspectorTitle closeLabel="Закрыть настройки объекта" onClose={onClose}>
        {preset.label}
      </InspectorTitle>

      <label className={styles.field}>
        <span>Подпись на схеме</span>
        <input
          className={styles.input}
          disabled={isReadOnly}
          maxLength={INVITE_GUEST_LIMITS.hallObjectLabel}
          onChange={(event) => onUpdate({ label: event.target.value }, `label:${object.id}`)}
          placeholder={preset.label}
          value={object.label ?? ""}
        />
      </label>

      <div className={styles.field}>
        <span>Поворот</span>
        <RotateControl
          degrees={object.rotation ?? 0}
          disabled={isReadOnly}
          onRotate={onRotate}
        />
      </div>

      <p className={styles.muted}>
        Двигайте объект мышью, размер меняйте угловой ручкой, поворот — круглой ручкой сверху. Гости
        увидят его на своей схеме зала.
      </p>

      {isReadOnly ? null : <ItemActions onDuplicate={onDuplicate} onRemove={onRemove} />}
    </aside>
  );
}
