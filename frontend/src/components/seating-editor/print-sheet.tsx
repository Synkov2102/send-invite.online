import type { InviteTable } from "@/lib/invite-guest-types";
import type { PlannerPerson } from "./seating-people";
import styles from "./seating-editor.module.css";

/** Shown only when printing: every table with the people at it. */
export function PrintSheet({
  couple,
  seatedPeopleByTable,
  tables,
}: Readonly<{
  couple: string;
  seatedPeopleByTable: Map<string, PlannerPerson[]>;
  tables: InviteTable[];
}>) {
  return (
    <div className={styles.printSheet}>
      <h1>Рассадка гостей · {couple}</h1>
      <ol>
        {tables.map((table) => {
          const seated = seatedPeopleByTable.get(table.id) ?? [];

          return (
            <li key={table.id}>
              <h2>
                {table.name}{" "}
                <small>
                  ({seated.length} из {table.capacity})
                </small>
              </h2>
              <p>{seated.map((person) => person.label).join(", ") || "—"}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
