import {
  Box,
  LayoutDashboard,
  Magnet,
  Minus,
  Plus,
  Printer,
  Redo2,
  Shapes,
  Undo2,
  X,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useDismiss } from "@/lib/use-dismiss";
import { HALL_OBJECT_PRESETS } from "@/lib/hall-layout";
import {
  INVITE_GUEST_LIMITS,
  INVITE_HALL_OBJECT_KINDS,
  type InviteHallObjectKind,
  type InviteTableShape,
} from "@/lib/invite-guest-types";
import styles from "./seating-editor.module.css";
import { TABLE_SHAPES } from "./table-inspector";

export const ZOOM_LEVELS = [0.75, 1, 1.25, 1.5, 2];

/** A button with a drop-down menu that closes when focus leaves it. */
function MenuButton({
  buttonClassName,
  children,
  disabled,
  icon,
  label,
}: Readonly<{
  buttonClassName: string;
  children: (close: () => void) => ReactNode;
  disabled: boolean;
  icon: ReactNode;
  label: string;
}>) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useDismiss(rootRef, isOpen, () => setIsOpen(false));

  return (
    <div
      className={styles.addMenu}
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setIsOpen(false);
        }
      }}
    >
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={buttonClassName}
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        type="button"
      >
        {icon}
        {label}
      </button>
      {isOpen ? (
        <div className={`${styles.addMenuList} ${styles.addMenuLeft}`} role="menu">
          {children(() => setIsOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

/** Add table / landmark, undo, picked-guests hint, zoom, snap, 2D/3D and print. */
export function EditorToolbar({
  canRedo,
  canUndo,
  isReadOnly,
  objectCount,
  onAddCoupleTable,
  onAddObject,
  onAddTable,
  onChangeView,
  onClearSelection,
  onRedo,
  onSetZoom,
  onToggleSnap,
  onUndo,
  onZoom,
  selectedCount,
  snap,
  tableCount,
  view,
  zoom,
}: Readonly<{
  canRedo: boolean;
  canUndo: boolean;
  isReadOnly: boolean;
  objectCount: number;
  onAddCoupleTable: () => void;
  onAddObject: (kind: InviteHallObjectKind) => void;
  onAddTable: (shape: InviteTableShape) => void;
  onChangeView: (view: "2d" | "3d") => void;
  onClearSelection: () => void;
  onRedo: () => void;
  onSetZoom: (zoom: number) => void;
  onToggleSnap: () => void;
  onUndo: () => void;
  onZoom: (step: number) => void;
  selectedCount: number;
  snap: boolean;
  tableCount: number;
  view: "2d" | "3d";
  zoom: number;
}>) {
  return (
    <div className={styles.toolbar}>
      {isReadOnly ? null : (
        <>
          <MenuButton
            buttonClassName={styles.primary}
            disabled={tableCount >= INVITE_GUEST_LIMITS.tablesPerSite}
            icon={<Plus aria-hidden size={15} />}
            label="Стол"
          >
            {(close) =>
              TABLE_SHAPES.map(([shape, label]) => (
                <button
                  key={shape}
                  onClick={() => {
                    onAddTable(shape);
                    close();
                  }}
                  role="menuitem"
                  type="button"
                >
                  <i aria-hidden className={styles[`shapeIcon_${shape}`]} />
                  {label}
                </button>
              ))
            }
          </MenuButton>
          <MenuButton
            buttonClassName={styles.toolButton}
            disabled={objectCount >= INVITE_GUEST_LIMITS.hallObjectsPerSite}
            icon={<Shapes aria-hidden size={15} />}
            label="Объекты"
          >
            {(close) => (
              <>
                {INVITE_HALL_OBJECT_KINDS.map((kind) => (
                  <button
                    key={kind}
                    onClick={() => {
                      onAddObject(kind);
                      close();
                    }}
                    role="menuitem"
                    type="button"
                  >
                    <i aria-hidden className={styles[`objectIcon_${kind}`]} />
                    {HALL_OBJECT_PRESETS[kind].label}
                  </button>
                ))}
                <button
                  disabled={tableCount >= INVITE_GUEST_LIMITS.tablesPerSite}
                  onClick={() => {
                    onAddCoupleTable();
                    close();
                  }}
                  role="menuitem"
                  type="button"
                >
                  <i aria-hidden className={styles.shapeIcon_rect} />
                  Стол молодожёнов
                </button>
              </>
            )}
          </MenuButton>
          <button
            aria-label="Отменить"
            className={`${styles.toolButton} ${styles.iconOnly}`}
            disabled={!canUndo}
            onClick={onUndo}
            title="Отменить (Ctrl Z)"
            type="button"
          >
            <Undo2 aria-hidden size={15} />
          </button>
          <button
            aria-label="Вернуть"
            className={`${styles.toolButton} ${styles.iconOnly}`}
            disabled={!canRedo}
            onClick={onRedo}
            title="Вернуть (Ctrl Shift Z)"
            type="button"
          >
            <Redo2 aria-hidden size={15} />
          </button>
        </>
      )}
      {selectedCount > 0 ? (
        <span className={styles.selectionHint}>
          Выбрано {selectedCount} — нажмите на стол
          <button aria-label="Снять выбор" onClick={onClearSelection} type="button">
            <X aria-hidden size={12} />
          </button>
        </span>
      ) : null}
      <span className={styles.spacer} />
      {view === "2d" ? (
        <>
          <div className={styles.zoom} role="group" aria-label="Масштаб">
            <button
              aria-label="Уменьшить"
              disabled={zoom === ZOOM_LEVELS[0]}
              onClick={() => onZoom(-1)}
              type="button"
            >
              <Minus aria-hidden size={14} />
            </button>
            <button onClick={() => onSetZoom(1)} title="Вписать зал" type="button">
              {Math.round(zoom * 100)}%
            </button>
            <button
              aria-label="Увеличить"
              disabled={zoom === ZOOM_LEVELS.at(-1)}
              onClick={() => onZoom(1)}
              type="button"
            >
              <Plus aria-hidden size={14} />
            </button>
          </div>
          <button
            aria-label="Привязка к сетке"
            aria-pressed={snap}
            className={`${styles.toolButton} ${styles.iconOnly} ${snap ? styles.isOn : ""}`}
            onClick={onToggleSnap}
            title={snap ? "Привязка к сетке включена" : "Привязка к сетке выключена"}
            type="button"
          >
            <Magnet aria-hidden size={15} />
          </button>
        </>
      ) : null}
      <div className={styles.viewSwitch} role="group" aria-label="Вид">
        <button
          aria-pressed={view === "2d"}
          className={view === "2d" ? styles.isActiveView : ""}
          onClick={() => onChangeView("2d")}
          type="button"
        >
          <LayoutDashboard aria-hidden size={14} />
          2D
        </button>
        <button
          aria-pressed={view === "3d"}
          className={view === "3d" ? styles.isActiveView : ""}
          onClick={() => onChangeView("3d")}
          type="button"
        >
          <Box aria-hidden size={14} />
          3D
        </button>
      </div>
      <button
        aria-label="Распечатать рассадку"
        className={`${styles.toolButton} ${styles.iconOnly}`}
        disabled={tableCount === 0}
        onClick={() => window.print()}
        title="Распечатать рассадку"
        type="button"
      >
        <Printer aria-hidden size={15} />
      </button>
    </div>
  );
}
