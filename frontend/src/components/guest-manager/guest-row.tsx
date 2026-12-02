"use client";

import {
  Armchair,
  Check,
  Copy,
  Eye,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Share2,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { useDismiss } from "@/lib/use-dismiss";
import {
  deleteInviteGuest,
  setInviteGuestSent,
  regenerateInviteGuestLink,
  updateInviteGuest,
} from "@/lib/api/guests";
import {
  getGuestPersonLabel,
  INVITE_GUEST_LIMITS,
  INVITE_GUEST_SALUTATIONS,
  type InviteGuestSalutation,
  type ManagedInviteGuest,
} from "@/lib/invite-guest-types";
import styles from "./guest-manager.module.css";
import { getGuestUrl, getInviteMessage } from "./guest-links";

type GuestRowProps = {
  guest: ManagedInviteGuest;
  /** Personal links open only on a published site; until then copying is off. */
  isPublished: boolean;
  isReadOnly: boolean;
  onChange: (guest: ManagedInviteGuest) => void;
  onDelete: (guestId: string) => void;
  rsvpEnabled: boolean;
  siteId: string;
  /** Where the party sits, from the seating plan. */
  tableNames: string[];
  /** The couple's wording before the link, see getInviteMessage. */
  messageTemplate: string;
};

const subscribeNever = () => () => {};

/** Web Share exists only in the browser, so the server always renders without it. */
function useCanShare() {
  return useSyncExternalStore(
    subscribeNever,
    () => "share" in navigator,
    () => false,
  );
}

/**
 * One field per person: each keeps its id (and with it the seat and «придёт»
 * answer) through renames; a removed person's id goes, a new one comes without.
 */
type DraftPerson = { id?: string; key: string; name: string };

/** «Анна и Сергей» → «АС», «Мама» → «М»: a quick anchor for the eye in a long list. */
function getInitials(name: string) {
  return name
    .split(/\s+и\s+|[\s,]+/)
    .filter((word) => /\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word.match(/\p{L}/u)?.[0].toUpperCase())
    .join("");
}

function toDraft(guest: ManagedInviteGuest) {
  return {
    displayName: guest.displayName,
    group: guest.group,
    note: guest.note,
    people: guest.people.map((person): DraftPerson => ({ ...person, key: person.id })),
    salutation: guest.salutation as InviteGuestSalutation,
  };
}

function getResponseStatus(guest: ManagedInviteGuest) {
  if (!guest.response) {
    return { label: "Нет ответа", tone: styles.isWaiting };
  }

  if (guest.people.length > 1) {
    const attending = guest.response.attendingPersonIds.length;

    return {
      label: attending === 0 ? "Не придут" : `Придут ${attending} из ${guest.people.length}`,
      tone: attending === 0 ? styles.isDeclined : styles.isAnswered,
    };
  }

  return { label: "Ответ получен", tone: styles.isAnswered };
}

export function GuestRow({
  guest,
  isPublished,
  isReadOnly,
  onChange,
  onDelete,
  rsvpEnabled,
  siteId,
  tableNames,
  messageTemplate,
}: GuestRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"link" | "message" | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAutoMarked, setIsAutoMarked] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useDismiss(menuRef, isMenuOpen, () => setIsMenuOpen(false));
  const canShare = useCanShare();
  const [draft, setDraft] = useState(() => toDraft(guest));

  // Links open only on a published site that has not expired yet.
  const linkBlock = isReadOnly
    ? "Срок доступа истёк — ссылки не открываются"
    : isPublished
      ? null
      : "Ссылки заработают после публикации сайта";
  const status = getResponseStatus(guest);
  const answers = guest.response?.answers
    .map((answer) => answer.values.join(", "))
    .filter(Boolean)
    .join(" · ");
  const attendingIds = new Set(guest.response?.attendingPersonIds ?? []);

  async function run(action: () => Promise<void>) {
    setError(null);
    setIsBusy(true);

    try {
      await action();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Не удалось сохранить.");
    } finally {
      setIsBusy(false);
    }
  }

  /**
   * Copying or sharing counts as sent: the list then shows who is still waiting.
   * Said out loud then, because a copied link is not always a sent one.
   */
  async function markSent(isAuto = false) {
    if (isReadOnly || guest.sentAt) {
      return;
    }

    try {
      onChange(await setInviteGuestSent(siteId, guest.id, true));

      if (isAuto) {
        setIsAutoMarked(true);
        window.setTimeout(() => setIsAutoMarked(false), 8000);
      }
    } catch {
      // The link is already copied; a missed mark is not worth an error.
    }
  }

  async function copy(kind: "link" | "message") {
    const url = getGuestUrl(guest.token);

    setIsMenuOpen(false);

    try {
      await navigator.clipboard.writeText(
        kind === "link" ? url : `${getInviteMessage(guest, messageTemplate)}\n${url}`,
      );
    } catch {
      // Blocked clipboard (in-app browsers): show the link so it can be copied by hand.
      setError(`Не удалось скопировать. Ссылка гостя: ${url}`);
      return;
    }

    setError(null);
    setCopied(kind);
    setIsMenuOpen(false);
    window.setTimeout(() => setCopied(null), 2000);
    void markSent(true);
  }

  async function shareLink() {
    try {
      await navigator.share({
        text: getInviteMessage(guest, messageTemplate),
        url: getGuestUrl(guest.token),
      });
      void markSent(true);
    } catch {
      // Closing the share sheet is not an error worth showing.
    }
  }

  /** Opens the form with the saved guest, not what was typed before a cancel. */
  function startEditing() {
    setDraft(toDraft(guest));
    setIsEditing(true);
  }

  function updatePerson(key: string, name: string) {
    setDraft({
      ...draft,
      people: draft.people.map((person) => (person.key === key ? { ...person, name } : person)),
    });
  }

  function save() {
    const people = draft.people.map(({ id, name }) => ({ id, name: name.trim() }));

    void run(async () => {
      onChange(
        await updateInviteGuest(siteId, guest.id, {
          displayName: draft.displayName,
          group: draft.group,
          note: draft.note,
          people,
          salutation: draft.salutation,
        }),
      );
      setIsEditing(false);
    });
  }

  if (isEditing) {
    return (
      <li className={styles.row}>
        <form
          className={styles.editForm}
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <label>
            <span>Обращение</span>
            <select
              onChange={(event) =>
                setDraft({ ...draft, salutation: event.target.value as InviteGuestSalutation })
              }
              value={draft.salutation}
            >
              {INVITE_GUEST_SALUTATIONS.map((salutation) => (
                <option key={salutation} value={salutation}>
                  {salutation}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Как обратиться в приглашении</span>
            <input
              maxLength={120}
              onChange={(event) => setDraft({ ...draft, displayName: event.target.value })}
              required
              value={draft.displayName}
            />
          </label>
          <fieldset className={`${styles.full} ${styles.people}`}>
            <legend>Кто приглашён — пустое имя для «+1»</legend>
            {draft.people.map((person, index) => (
              <div className={styles.person} key={person.key}>
                <input
                  aria-label={`Человек ${index + 1}`}
                  maxLength={INVITE_GUEST_LIMITS.personName}
                  onChange={(event) => updatePerson(person.key, event.target.value)}
                  placeholder={getGuestPersonLabel("", index)}
                  value={person.name}
                />
                <button
                  aria-label={`Убрать: ${getGuestPersonLabel(person.name, index)}`}
                  disabled={draft.people.length === 1}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      people: draft.people.filter((item) => item.key !== person.key),
                    })
                  }
                  type="button"
                >
                  <X aria-hidden size={15} />
                </button>
              </div>
            ))}
            {draft.people.length < INVITE_GUEST_LIMITS.peopleMax ? (
              <button
                className={styles.addPerson}
                onClick={() =>
                  setDraft({
                    ...draft,
                    people: [...draft.people, { key: crypto.randomUUID(), name: "" }],
                  })
                }
                type="button"
              >
                <Plus aria-hidden size={14} />
                Добавить человека
              </button>
            ) : null}
          </fieldset>
          <label>
            <span>Группа</span>
            <input
              maxLength={80}
              onChange={(event) => setDraft({ ...draft, group: event.target.value })}
              placeholder="Сторона невесты"
              value={draft.group}
            />
          </label>
          <label>
            <span>Заметка для себя</span>
            <input
              maxLength={500}
              onChange={(event) => setDraft({ ...draft, note: event.target.value })}
              value={draft.note}
            />
          </label>
          <div className={styles.editActions}>
            <button className={styles.primary} disabled={isBusy} type="submit">
              {isBusy ? "Сохраняем…" : "Сохранить"}
            </button>
            <button disabled={isBusy} onClick={() => setIsEditing(false)} type="button">
              Отмена
            </button>
          </div>
          {error ? (
            <p className={styles.error} role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </li>
    );
  }

  return (
    <li className={styles.row}>
      <span aria-hidden className={styles.avatar}>
        {getInitials(guest.displayName)}
      </span>
      <div className={styles.who}>
        <strong>
          <small>{guest.salutation}</small> {guest.displayName}
        </strong>
        <p className={styles.meta}>
          {guest.people.length > 1
            ? guest.people.map((person, index) => (
                <span
                  className={
                    guest.response && attendingIds.has(person.id) ? styles.attending : undefined
                  }
                  key={person.id}
                  title={
                    guest.response
                      ? attendingIds.has(person.id)
                        ? "Придёт"
                        : "Не придёт"
                      : undefined
                  }
                >
                  {getGuestPersonLabel(person.name, index)}
                </span>
              ))
            : null}
          {tableNames.map((name) => (
            <span className={styles.table} key={name}>
              <Armchair aria-hidden size={12} />
              {name}
            </span>
          ))}
          {guest.group || guest.note ? (
            <em>{[guest.group, guest.note].filter(Boolean).join(" · ")}</em>
          ) : null}
        </p>
        {rsvpEnabled && answers ? <small className={styles.answers}>{answers}</small> : null}
      </div>

      <div className={styles.statuses}>
        {rsvpEnabled ? (
          <span className={`${styles.status} ${status.tone}`}>{status.label}</span>
        ) : null}
        <span className={`${styles.status} ${guest.sentAt ? styles.isSent : styles.isNotSent}`}>
          {guest.sentAt ? "Отправлено" : "Не отправлено"}
        </span>
      </div>

      <div className={styles.rowActions}>
        <button
          className={styles.primary}
          disabled={Boolean(linkBlock)}
          onClick={() => void copy("message")}
          title={linkBlock ?? "Текст с обращением и ссылка — вставьте в мессенджер"}
          type="button"
        >
          {copied === "message" ? <Check aria-hidden size={15} /> : <Copy aria-hidden size={15} />}
          {copied === "message" ? "Скопировано" : "Скопировать"}
        </button>
        {canShare ? (
          <button
            aria-label="Отправить"
            className={styles.iconButton}
            disabled={Boolean(linkBlock)}
            onClick={() => void shareLink()}
            title={linkBlock ?? "Отправить"}
            type="button"
          >
            <Share2 aria-hidden size={15} />
          </button>
        ) : null}
        {isReadOnly ? null : (
          <button
            aria-label="Изменить"
            className={styles.iconButton}
            onClick={startEditing}
            title="Изменить"
            type="button"
          >
            <Pencil aria-hidden size={15} />
          </button>
        )}
        <div
          className={styles.more}
          ref={menuRef}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setIsMenuOpen(false);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setIsMenuOpen(false);
            }
          }}
        >
          <button
            aria-expanded={isMenuOpen}
            aria-haspopup="menu"
            aria-label="Ещё"
            className={styles.iconButton}
            onClick={() => setIsMenuOpen((current) => !current)}
            type="button"
          >
            <MoreHorizontal aria-hidden size={15} />
          </button>
          {isMenuOpen ? (
            <div className={styles.moreMenu} role="menu">
              <a
                href={`/dashboard/sites/${siteId}/guests/${guest.id}`}
                rel="noreferrer"
                role="menuitem"
                target="_blank"
              >
                <Eye aria-hidden size={15} />
                Посмотреть как гость
              </a>
              <button
                disabled={Boolean(linkBlock)}
                onClick={() => void copy("link")}
                role="menuitem"
                type="button"
              >
                <Link2 aria-hidden size={15} />
                {copied === "link" ? "Ссылка скопирована" : "Только ссылка"}
              </button>
              {isReadOnly ? null : (
                <>
                  {guest.sentAt ? (
                    <button
                      disabled={isBusy}
                      onClick={() => {
                        setIsMenuOpen(false);
                        void run(async () =>
                          onChange(await setInviteGuestSent(siteId, guest.id, false)),
                        );
                      }}
                      role="menuitem"
                      type="button"
                    >
                      <Undo2 aria-hidden size={15} />
                      Снять отметку «Отправлено»
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        void markSent();
                      }}
                      role="menuitem"
                      type="button"
                    >
                      <Send aria-hidden size={15} />
                      Отметить как отправленное
                    </button>
                  )}
                  <button
                    disabled={isBusy}
                    onClick={() => {
                      setIsMenuOpen(false);

                      if (
                        window.confirm("Старая ссылка перестанет открываться. Выпустить новую?")
                      ) {
                        void run(async () =>
                          onChange(await regenerateInviteGuestLink(siteId, guest.id)),
                        );
                      }
                    }}
                    role="menuitem"
                    type="button"
                  >
                    <RefreshCw aria-hidden size={15} />
                    <span className={styles.menuText}>
                      Новая ссылка
                      <small>Если ссылку переслали не тому — старая перестанет работать</small>
                    </span>
                  </button>
                  <button
                    className={styles.danger}
                    disabled={isBusy}
                    onClick={() => {
                      setIsMenuOpen(false);

                      if (window.confirm(`Удалить «${guest.displayName}» из списка гостей?`)) {
                        void run(async () => {
                          await deleteInviteGuest(siteId, guest.id);
                          onDelete(guest.id);
                        });
                      }
                    }}
                    role="menuitem"
                    type="button"
                  >
                    <Trash2 aria-hidden size={15} />
                    Удалить
                  </button>
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>
      {isAutoMarked ? (
        <p className={styles.rowHint} role="status">
          Отметили как отправленное. Если не отправили — снимите отметку в меню «⋯».
        </p>
      ) : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}
