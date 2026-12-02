"use client";

import {
  Armchair,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Info,
  Link2,
  MessageSquareText,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createInviteGuests, markInviteGuestsSent } from "@/lib/api/guests";
import { parseGuestList } from "@/lib/guest-import";
import { pluralizeRu } from "@/lib/pluralize-ru";
import {
  getGuestPersonLabel,
  type InviteSeating,
  type ManagedInviteGuest,
} from "@/lib/invite-guest-types";
import styles from "./guest-manager.module.css";
import { DEFAULT_INVITE_MESSAGE, getGuestUrl, getInviteMessage } from "./guest-links";
import { GuestRow } from "./guest-row";

type GuestFilter = "all" | "notSent" | "noAnswer";

function Progress({ total, value }: Readonly<{ total: number; value: number }>) {
  return (
    <span aria-hidden className={styles.progress}>
      <i style={{ width: `${total ? Math.round((value / total) * 100) : 0}%` }} />
    </span>
  );
}

/** The one link for everyone (a group chat, a mailing): guests type their name in the form. */
function SharedLinkCard({
  blockReason,
  siteId,
}: Readonly<{ blockReason: string | null; siteId: string }>) {
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    const url = `${window.location.origin}/invite/sites/${siteId}`;

    try {
      await navigator.clipboard.writeText(url);
      setError(null);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setError(`Не удалось скопировать: ${url}`);
    }
  }

  return (
    <div className={styles.sharedLink}>
      <div className={styles.sharedHead}>
        <Link2 aria-hidden size={18} />
        <span>
          <strong>Общая ссылка</strong>
          <small>Для общего чата и всех, кого нет в списке: гость сам укажет имя</small>
        </span>
      </div>
      <button disabled={Boolean(blockReason)} onClick={() => void copy()} type="button">
        {isCopied ? <Check aria-hidden size={15} /> : <Copy aria-hidden size={15} />}
        {isCopied ? "Скопировано" : "Скопировать общую ссылку"}
      </button>
      <small className={styles.sharedNote}>
        Ответы по общей ссылке не привязываются к списку гостей — они в «Мои сайты» →{" "}
        <Link href="/dashboard">«Посмотреть ответы»</Link>.
      </small>
      {/* Said in words, not a tooltip: phones show no tooltips. */}
      {blockReason ? <small className={styles.blockReason}>{blockReason}</small> : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const FILTERS: Array<[GuestFilter, string]> = [
  ["all", "Все"],
  ["notSent", "Не отправлено"],
  ["noAnswer", "Без ответа"],
];

type GuestManagerProps = {
  accessExpired: boolean;
  initialGuests: ManagedInviteGuest[];
  initialSeating: InviteSeating;
  /** An unpaid draft: the notice leads to publishing. */
  isPaid: boolean;
  isPublished: boolean;
  limit: number;
  rsvpEnabled: boolean;
  showSeating: boolean;
  siteId: string;
};

export default function GuestManager({
  accessExpired,
  initialGuests,
  initialSeating,
  isPaid,
  isPublished,
  limit,
  rsvpEnabled,
  showSeating,
  siteId,
}: GuestManagerProps) {
  const [guests, setGuests] = useState(initialGuests);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<GuestFilter>("all");
  // Guests sent or answered while a filter is on stay in view until it changes,
  // so «Скопировано» is seen and the next row does not jump under the pointer.
  const [keptIds, setKeptIds] = useState<string[]>([]);
  // Open for an empty list; after that it stays as the couple left it, so adding
  // a second batch does not mean reopening the form.
  const [isImportOpen, setIsImportOpen] = useState(initialGuests.length === 0);
  const [bulkNote, setBulkNote] = useState<string | null>(null);
  const [messageTemplate, setMessageTemplate] = useState(DEFAULT_INVITE_MESSAGE);
  const messageKey = `invite.guestMessage.${siteId}`;

  // The wording is kept in this browser: read after hydration, so the server page matches.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(messageKey);

      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
        setMessageTemplate(saved);
      }
    } catch {
      // Private mode: the default wording is used.
    }
  }, [messageKey]);

  function changeMessageTemplate(value: string) {
    setMessageTemplate(value);

    try {
      window.localStorage.setItem(messageKey, value);
    } catch {
      // Private mode: the wording lasts for this visit.
    }
  }
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const linkBlock = accessExpired
    ? "Срок доступа истёк — ссылки не открываются"
    : isPublished
      ? null
      : "Заработает после публикации сайта";

  const parsedImport = useMemo(() => parseGuestList(importText), [importText]);
  const peopleCount = guests.reduce((total, guest) => total + guest.people.length, 0);
  const answeredCount = guests.filter((guest) => guest.response).length;
  const sentCount = guests.filter((guest) => guest.sentAt).length;
  const normalize = (text: string) => text.toLowerCase().replace(/ё/g, "е");
  const search = normalize(query.trim());
  // A long list: find a guest by any name, group or note, or show who is still waiting.
  const visibleGuests = guests.filter(
    (guest) =>
      (filter === "all" ||
        keptIds.includes(guest.id) ||
        (filter === "notSent" && !guest.sentAt) ||
        (filter === "noAnswer" && !guest.response)) &&
      (!search ||
        [guest.displayName, guest.group, guest.note, ...guest.people.map((person) => person.name)]
          .map(normalize)
          .join(" ")
          .includes(search)),
  );
  const filterCounts: Record<GuestFilter, number> = {
    all: guests.length,
    noAnswer: guests.length - answeredCount,
    notSent: guests.length - sentCount,
  };
  // Grouped by «Сторона невесты»…, in the order groups first appear; no headers without groups.
  const groups = [...new Set(visibleGuests.map((guest) => guest.group.trim()))];
  const showGroups = groups.some(Boolean);
  const guestGroups = groups
    .sort((a, b) => Number(!a) - Number(!b))
    .map((group) => ({
      group,
      guests: visibleGuests.filter((guest) => guest.group.trim() === group),
    }));
  const remaining = limit - guests.length;
  const tableNames = new Map(initialSeating.tables.map((table) => [table.id, table.name]));
  const seatingCount = {
    seated: guests
      .flatMap((guest) => guest.people)
      .filter((person) => tableNames.has(initialSeating.assignments[person.id] ?? "")).length,
    tables: initialSeating.tables.length,
  };

  /** The tables the guest's people sit at, as the seating editor last saved them. */
  function getTableNames(guest: ManagedInviteGuest) {
    return [
      ...new Set(
        guest.people.flatMap((person) => {
          const name = tableNames.get(initialSeating.assignments[person.id] ?? "");

          return name ? [name] : [];
        }),
      ),
    ];
  }

  /** Phones keep the list first: this jumps to the form below it. */
  function openImport() {
    setIsImportOpen(true);
    window.requestAnimationFrame(() =>
      document.getElementById("add-guests")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  /** Every unsent invitation as one text, for a mailing tool or a helper who sends them. */
  async function copyUnsent() {
    const unsent = guests.filter((guest) => !guest.sentAt);
    const text = unsent
      .map((guest) => `${getInviteMessage(guest, messageTemplate)}\n${getGuestUrl(guest.token)}`)
      .join("\n\n");

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setBulkNote("Не удалось скопировать: браузер не дал доступ к буферу обмена.");
      return;
    }

    if (
      !window.confirm(
        `Скопировано приглашений: ${unsent.length}. Отметить их как отправленные?`,
      )
    ) {
      setBulkNote(`Скопировано приглашений: ${unsent.length}.`);
      return;
    }

    setIsBulkBusy(true);

    try {
      const { guestIds, sentAt } = await markInviteGuestsSent(
        siteId,
        unsent.map((guest) => guest.id),
      );
      const marked = new Set(guestIds);

      setGuests((current) =>
        current.map((guest) => (marked.has(guest.id) ? { ...guest, sentAt } : guest)),
      );
      setKeptIds((current) => [...new Set([...current, ...guestIds])]);
      setBulkNote(`Скопировано и отмечено отправленными: ${guestIds.length}.`);
    } catch (error) {
      setBulkNote(error instanceof Error ? error.message : "Не удалось отметить приглашения.");
    } finally {
      setIsBulkBusy(false);
    }
  }

  /** A table for Excel: who, where they sit, the personal link, sent and answered. */
  function exportLinks() {
    // An apostrophe keeps Excel from running «=…», «+…», «-…», «@…» as a formula.
    const cell = (value: string) =>
      `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
    const rows = [
      [
        "Обращение",
        "Гость",
        "Состав",
        "Группа",
        "Стол",
        "Именная ссылка",
        "Отправлено",
        "Ответ",
        "Ответы анкеты",
        "Заметка",
      ],
      ...guests.map((guest) => [
        guest.salutation,
        guest.displayName,
        guest.people.map((person, index) => getGuestPersonLabel(person.name, index)).join(", "),
        guest.group,
        getTableNames(guest).join(", "),
        getGuestUrl(guest.token),
        guest.sentAt ? "да" : "нет",
        !guest.response
          ? "нет ответа"
          : guest.people.length > 1
            ? `придут ${guest.response.attendingPersonIds.length} из ${guest.people.length}`
            : "ответил",
        // The same as the row shows: each question's answer, in order.
        (guest.response?.answers ?? [])
          .map((answer) => answer.values.join(", "))
          .filter(Boolean)
          .join(" · "),
        guest.note,
      ]),
    ];
    // «;» and a BOM: Excel in Russian opens it in columns and reads Cyrillic right.
    const csv = "\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
    const link = document.createElement("a");

    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "gosti-i-ssylki.csv";
    // In the page and revoked a moment later: Safari and Firefox read the file after click().
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async function importGuests() {
    setImportError(null);
    setIsImporting(true);

    try {
      const result = await createInviteGuests(siteId, parsedImport);

      setGuests((current) => [...current, ...result.guests]);
      setImportText("");
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Не удалось добавить гостей.");
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div className={styles.manager}>
      {accessExpired ? (
        <p className={styles.notice} role="status">
          <Info aria-hidden size={16} />
          Срок доступа к приглашению истёк — именные ссылки больше не открываются.
        </p>
      ) : !isPublished ? (
        <p className={styles.notice} role="status">
          <Info aria-hidden size={16} />
          <span>
            Список можно готовить заранее: именные ссылки начнут открываться после публикации сайта.
            {isPaid ? null : (
              <>
                {" "}
                <Link href={`/editor?site=${siteId}&step=publish`}>Перейти к публикации</Link>
              </>
            )}
          </span>
        </p>
      ) : null}

      <div className={`${styles.content} ${guests.length > 0 ? styles.hasGuests : ""}`}>
        <section className={styles.summary} aria-label="Сводка по гостям">
          <div>
            <span>Приглашений</span>
            <strong>{guests.length}</strong>
            <small>
              {peopleCount} {pluralizeRu(peopleCount, ["человек", "человека", "человек"])}
            </small>
          </div>
          <div>
            <span>Отправлено</span>
            <strong>
              {sentCount}
              <small> из {guests.length}</small>
            </strong>
            <Progress total={guests.length} value={sentCount} />
          </div>
          {rsvpEnabled ? (
            <div>
              <span>Ответили</span>
              <strong>
                {answeredCount}
                <small> из {guests.length}</small>
              </strong>
              <Progress total={guests.length} value={answeredCount} />
            </div>
          ) : null}
          <div>
            <span>Рассажено</span>
            {seatingCount.tables ? (
              <>
                <strong>
                  {seatingCount.seated}
                  <small> из {peopleCount}</small>
                </strong>
                <Progress total={peopleCount} value={seatingCount.seated} />
              </>
            ) : (
              <Link className={styles.summaryLink} href={`/dashboard/sites/${siteId}/seating`}>
                Рассадка не начата
                <ArrowRight aria-hidden size={14} />
              </Link>
            )}
          </div>
        </section>

        <aside className={styles.aside}>
          <SharedLinkCard blockReason={linkBlock} siteId={siteId} />

          {accessExpired ? null : (
            <details
              className={styles.import}
              id="add-guests"
              onToggle={(event) => setIsImportOpen(event.currentTarget.open)}
              open={isImportOpen}
            >
              <summary className={styles.importHead}>
                <UserPlus aria-hidden size={18} />
                <span>
                  <strong>Добавить гостей</strong>
                  <small>Каждому — своя ссылка с обращением по имени</small>
                </span>
                <ChevronDown aria-hidden className={styles.chevron} size={16} />
              </summary>
              <p className={styles.importHint}>
                По одному приглашению на строку: «Анна и Сергей», «Ольга, Игорь, Маша», «Олег +1».
                Обращение подставим сами — его можно поправить у гостя.
              </p>
              <textarea
                aria-label="Список гостей"
                className={styles.textarea}
                onChange={(event) => setImportText(event.target.value)}
                placeholder={"Анна и Сергей\nБабушка Валя\nОлег +1"}
                rows={5}
                value={importText}
              />
              <div className={styles.importFooter}>
                <span>
                  {parsedImport.length > remaining
                    ? `Можно добавить ещё ${Math.max(remaining, 0)} из ${limit}`
                    : `Можно добавить ещё ${remaining} ${pluralizeRu(remaining, ["приглашение", "приглашения", "приглашений"])}`}
                </span>
                <button
                  className={styles.primary}
                  disabled={
                    isImporting || parsedImport.length === 0 || parsedImport.length > remaining
                  }
                  onClick={() => void importGuests()}
                  type="button"
                >
                  {isImporting
                    ? "Добавляем…"
                    : parsedImport.length > 0
                      ? `Добавить ${parsedImport.length}`
                      : "Добавить"}
                </button>
              </div>
              {importError ? (
                <p className={styles.error} role="alert">
                  {importError}
                </p>
              ) : null}
            </details>
          )}

          <details className={styles.import}>
            <summary className={styles.importHead}>
              <MessageSquareText aria-hidden size={18} />
              <span>
                <strong>Текст приглашения</strong>
                <small>Что гость увидит перед ссылкой в мессенджере</small>
              </span>
              <ChevronDown aria-hidden className={styles.chevron} size={16} />
            </summary>
            <textarea
              aria-label="Текст приглашения"
              className={styles.textarea}
              maxLength={600}
              onChange={(event) => changeMessageTemplate(event.target.value)}
              rows={3}
              value={messageTemplate}
            />
            <p className={styles.importHint}>
              {"{обращение}"} и {"{имя}"} подставятся у каждого гостя, ссылка добавится в конце.
              Текст хранится в этом браузере.
            </p>
            <div className={styles.messagePreview}>
              {getInviteMessage(
                guests[0] ?? {
                  ...({} as ManagedInviteGuest),
                  displayName: "Анна и Сергей",
                  salutation: "Дорогие",
                },
                messageTemplate,
              )}
              <span>https://send-invite.online/i/…</span>
            </div>
            {messageTemplate !== DEFAULT_INVITE_MESSAGE ? (
              <button onClick={() => changeMessageTemplate(DEFAULT_INVITE_MESSAGE)} type="button">
                Вернуть как было
              </button>
            ) : null}
          </details>

          <Link className={styles.seatingCard} href={`/dashboard/sites/${siteId}/seating`}>
            <Armchair aria-hidden size={18} />
            <span>
              <strong>Рассадка</strong>
              <small>
                {seatingCount.tables
                  ? `${seatingCount.tables} ${pluralizeRu(seatingCount.tables, ["стол", "стола", "столов"])} · ${showSeating ? "стол показывается гостям" : "гостям стол не показывается"}`
                  : "Столы и схема зала ещё не созданы"}
              </small>
            </span>
            <ArrowRight aria-hidden size={16} />
          </Link>
        </aside>

        <section className={styles.main} aria-label="Список гостей">
          {guests.length === 0 ? (
            <div className={styles.empty}>
              <Users aria-hidden size={26} />
              <h2>Список гостей пока пуст</h2>
              <p>
                Добавьте тех, кому нужна именная ссылка. Остальным подойдёт общая ссылка на
                приглашение.
              </p>
            </div>
          ) : (
            <>
              <div className={styles.listTools}>
                <label className={styles.search}>
                  <Search aria-hidden size={15} />
                  <input
                    aria-label="Найти гостя"
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setKeptIds([]);
                    }}
                    placeholder="Найти гостя, группу или заметку"
                    type="search"
                    value={query}
                  />
                </label>
                <div className={styles.filters} role="group" aria-label="Показать">
                  {FILTERS.filter(([value]) => value !== "noAnswer" || rsvpEnabled).map(
                    ([value, label]) => (
                      <button
                        aria-pressed={filter === value}
                        key={value}
                        onClick={() => {
                          setFilter(value);
                          setKeptIds([]);
                        }}
                        type="button"
                      >
                        {label}
                        <b>{filterCounts[value]}</b>
                      </button>
                    ),
                  )}
                </div>
              </div>
              <div className={styles.bulkBar}>
                {accessExpired ? null : (
                  <button className={styles.quickAdd} onClick={openImport} type="button">
                    <UserPlus aria-hidden size={15} />
                    Добавить
                  </button>
                )}
                <button
                  disabled={Boolean(linkBlock) || isBulkBusy || filterCounts.notSent === 0}
                  onClick={() => void copyUnsent()}
                  title={linkBlock ?? undefined}
                  type="button"
                >
                  <Copy aria-hidden size={15} />
                  Скопировать неотправленные ({filterCounts.notSent})
                </button>
                <button
                  disabled={Boolean(linkBlock)}
                  onClick={exportLinks}
                  title={linkBlock ?? undefined}
                  type="button"
                >
                  <Download aria-hidden size={15} />
                  Выгрузить ссылки
                </button>
              </div>
              {bulkNote ? (
                <p className={styles.bulkNote} role="status">
                  {bulkNote}
                </p>
              ) : null}
              {visibleGuests.length === 0 ? (
                <p className={styles.nothingFound}>Никого не нашли — измените поиск или фильтр.</p>
              ) : null}
              {guestGroups.map(({ group, guests: groupGuests }) => (
                <section className={styles.group} key={group || "none"}>
                  {showGroups ? (
                    <h3 className={styles.groupTitle}>
                      {group || "Без группы"}
                      <span>{groupGuests.length}</span>
                    </h3>
                  ) : null}
                  <ul className={styles.list}>
                    {groupGuests.map((guest) => (
                      <GuestRow
                        guest={guest}
                        isPublished={isPublished}
                        isReadOnly={accessExpired}
                        key={guest.id}
                        onChange={(updated) => {
                          setKeptIds((current) =>
                            current.includes(updated.id) ? current : [...current, updated.id],
                          );
                          setGuests((current) =>
                            current.map((item) => (item.id === updated.id ? updated : item)),
                          );
                        }}
                        onDelete={(guestId) =>
                          setGuests((current) => current.filter((item) => item.id !== guestId))
                        }
                        rsvpEnabled={rsvpEnabled}
                        siteId={siteId}
                        messageTemplate={messageTemplate}
                    tableNames={getTableNames(guest)}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
