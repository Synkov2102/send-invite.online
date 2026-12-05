import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import styles from "./seating-editor.module.css";
import type { SaveStatus } from "./use-seating-autosave";

const SAVE_LABELS: Record<SaveStatus, string> = {
  error: "Не сохранено",
  idle: "",
  saved: "Сохранено",
  saving: "Сохраняем…",
};

/** Back link, title, seated count, the «guests see their table» switch and save state. */
export function EditorTopBar({
  couple,
  error,
  isReadOnly,
  onToggleShowSeating,
  peopleCount,
  seatedCount,
  showSeating,
  siteId,
  status,
}: Readonly<{
  couple: string;
  error: string | null;
  isReadOnly: boolean;
  onToggleShowSeating: () => void;
  peopleCount: number;
  seatedCount: number;
  showSeating: boolean;
  siteId: string;
  status: SaveStatus;
}>) {
  return (
    <header className={styles.topBar}>
      <Link className={styles.back} href={`/dashboard/sites/${siteId}/guests`}>
        <ArrowLeft aria-hidden size={15} />
        Гости
      </Link>
      <div className={styles.title}>
        <h1>Рассадка</h1>
        <span>{couple}</span>
      </div>
      <span className={styles.stat}>
        Рассажено <strong>{seatedCount}</strong> из {peopleCount}
      </span>
      <span className={`${styles.visibility} ${showSeating ? "" : styles.isOff}`}>
        {/* The same words as the switch in the invitation editor: one setting, one name. */}
        Показывать гостю его стол
        <button
          aria-checked={showSeating}
          aria-label="Показывать гостям их стол"
          className={styles.switch}
          disabled={isReadOnly}
          onClick={onToggleShowSeating}
          role="switch"
          type="button"
        />
      </span>
      <span
        className={`${styles.saveState} ${status === "error" ? styles.isError : ""}`}
        role="status"
        title={error ?? undefined}
      >
        {status === "idle" && isReadOnly ? "Только просмотр" : SAVE_LABELS[status]}
      </span>
    </header>
  );
}
