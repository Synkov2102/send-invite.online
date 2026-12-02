"use client";

import { useState } from "react";
import type { ManagedInviteGuest } from "@/lib/invite-guest-types";
import { NO_GROUP_LABEL, type PlannerPerson } from "./seating-people";
import styles from "./seating-editor.module.css";
import type { usePersonDrag } from "./use-person-drag";

type GuestPanelProps = {
  bindDrag: ReturnType<typeof usePersonDrag>["bind"];
  colorOf: (group: string) => string;
  guests: ManagedInviteGuest[];
  isReadOnly: boolean;
  onToggle: (personIds: string[]) => void;
  people: PlannerPerson[];
  selected: string[];
  /** Table name per seated person. */
  tableOf: (personId: string) => string | null;
};

type Filter = "unseated" | "all";

export function GuestPanel({
  bindDrag,
  colorOf,
  guests,
  isReadOnly,
  onToggle,
  people,
  selected,
  tableOf,
}: GuestPanelProps) {
  const [filter, setFilter] = useState<Filter>("unseated");
  const [query, setQuery] = useState("");
  const unseatedCount = people.filter((person) => tableOf(person.id) === null).length;
  const search = query.trim().toLowerCase();

  // Guests grouped by their group, keeping the order the couple entered them.
  const groups = new Map<string, Array<{ guest: ManagedInviteGuest; people: PlannerPerson[] }>>();

  for (const guest of guests) {
    const guestPeople = people.filter(
      (person) => person.guestId === guest.id && (filter === "all" || tableOf(person.id) === null),
    );
    const matches =
      !search ||
      guest.displayName.toLowerCase().includes(search) ||
      guestPeople.some((person) => person.label.toLowerCase().includes(search));

    if (guestPeople.length === 0 || !matches) {
      continue;
    }

    const group = guest.group.trim() || NO_GROUP_LABEL;

    groups.set(group, [...(groups.get(group) ?? []), { guest, people: guestPeople }]);
  }

  return (
    <aside className={`${styles.panel} ${styles.guestsPanel}`} aria-label="Гости">
      <div className={styles.panelHead}>
        <input
          aria-label="Найти гостя"
          className={styles.search}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Найти гостя"
          type="search"
          value={query}
        />
        <div className={styles.filterTabs} role="group" aria-label="Кого показать">
          <button
            aria-pressed={filter === "unseated"}
            className={filter === "unseated" ? styles.isActiveFilter : ""}
            onClick={() => setFilter("unseated")}
            type="button"
          >
            Без места {unseatedCount}
          </button>
          <button
            aria-pressed={filter === "all"}
            className={filter === "all" ? styles.isActiveFilter : ""}
            onClick={() => setFilter("all")}
            type="button"
          >
            Все {people.length}
          </button>
        </div>
      </div>

      {groups.size === 0 ? (
        <p className={styles.emptyNote}>
          {search
            ? "Никого не нашли."
            : filter === "unseated"
              ? "Все гости рассажены."
              : "Гостей пока нет — добавьте их на странице «Гости»."}
        </p>
      ) : (
        <div className={styles.guestGroups}>
          {!isReadOnly && filter === "unseated" ? (
            <p className={styles.muted}>
              Перетащите гостя на стол или выберите и нажмите на стол. Имя приглашения — вся группа.
            </p>
          ) : null}
          {[...groups.entries()].map(([group, items]) => (
            <section key={group}>
              <h3 className={styles.groupTitle}>
                <i
                  aria-hidden
                  className={styles.dot}
                  style={{ background: colorOf(group === NO_GROUP_LABEL ? "" : group) }}
                />
                {group}
              </h3>
              <ul className={styles.guestList}>
                {items.map(({ guest, people: guestPeople }) => {
                  const ids = guestPeople.map((person) => person.id);
                  const isSelected = ids.every((id) => selected.includes(id));
                  const singleTable = guest.people.length === 1 ? tableOf(ids[0]) : null;

                  return (
                    <li
                      className={`${styles.guestCard} ${isSelected ? styles.isSelected : ""}`}
                      key={guest.id}
                    >
                      <button
                        aria-pressed={isSelected}
                        className={styles.guestName}
                        disabled={isReadOnly}
                        onClick={() => onToggle(ids)}
                        type="button"
                        {...bindDrag(ids, guest.displayName)}
                      >
                        <i
                          aria-hidden
                          className={styles.dot}
                          style={{ background: colorOf(guest.group) }}
                        />
                        <span>{guest.displayName}</span>
                        {singleTable ? <small className={styles.muted}>{singleTable}</small> : null}
                      </button>
                      {guest.people.length > 1 ? (
                        <div className={styles.people}>
                          {guestPeople.map((person) => {
                            const table = tableOf(person.id);

                            return (
                              <button
                                aria-pressed={selected.includes(person.id)}
                                className={[
                                  styles.person,
                                  selected.includes(person.id) ? styles.isSelected : "",
                                  table ? styles.isSeated : "",
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                                disabled={isReadOnly}
                                key={person.id}
                                onClick={() => onToggle([person.id])}
                                type="button"
                                {...bindDrag([person.id], person.label)}
                              >
                                {person.label}
                                {table ? <small>· {table}</small> : null}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </aside>
  );
}
