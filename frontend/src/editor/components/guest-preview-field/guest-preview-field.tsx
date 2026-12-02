"use client";

import { ExternalLink, Link2, UserRound, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { parseGuestLine } from "@/lib/guest-import";
import {
  INVITE_GUEST_SALUTATIONS,
  type InviteGuestSalutation,
  type PersonalInviteGuest,
} from "@/lib/invite-guest-types";
import toggleStyles from "../editor-toggle/editor-toggle.module.css";
import { TextInput } from "../text-input";
import textFieldStyles from "../text-field/text-field.module.css";
import { useEditor } from "../../editor-context";
import { scrollPreviewToSection } from "../../lib/preview-scroll";
import styles from "./guest-preview-field.module.css";

export const SAMPLE_NAME = "Анна и Сергей";

export function createSampleGuest(
  name: string,
  salutation: InviteGuestSalutation,
): PersonalInviteGuest {
  const people = parseGuestLine(name)?.people ?? [{ name }];

  return {
    // Untrimmed so typing a space between names is not swallowed.
    displayName: name,
    id: "preview-guest",
    people: people.map((person, index) => ({ id: `preview-person-${index}`, name: person.name })),
    response: null,
    salutation,
  };
}

/** Editor-only sample guest: previews a personal link without saving anything. */
export function GuestPreviewField() {
  const {
    canStartGuestList,
    guestsSiteId,
    invite,
    isAuthenticated,
    isCreatingGuestList,
    previewGuest,
    saveLocalDraftNow,
    setPreviewGuest,
    setShowSeating,
    startGuestList,
  } = useEditor();
  const router = useRouter();
  const name = previewGuest?.displayName ?? SAMPLE_NAME;
  const salutation = (previewGuest?.salutation ?? "Дорогие") as InviteGuestSalutation;

  /** Saves the draft (or sends it the latest edits) first, then opens the page. */
  async function openPage(page: "guests" | "seating") {
    if (!canStartGuestList()) {
      return;
    }

    // Opened before the wait: a tab opened after it is blocked as a pop-up.
    const tab = isAuthenticated ? window.open("", "_blank") : null;
    const siteId = await startGuestList();

    if (!siteId) {
      tab?.close();
      return;
    }

    const url = `/dashboard/sites/${siteId}/${page}`;

    if (tab) {
      tab.location.href = url;
    } else {
      // No new tab (in-app browsers): leave the editor, keeping the last edit in its draft.
      saveLocalDraftNow();
      router.push(url);
    }
  }

  return (
    <div className={styles.root}>
      <div className={styles.modes}>
        <div>
          <Link2 aria-hidden size={16} />
          <strong>Общая ссылка</strong>
          <span>Одна для всех: в общий чат или рассылку. Гость сам пишет имя в анкете.</span>
        </div>
        <div>
          <UserRound aria-hidden size={16} />
          <strong>Именные ссылки</strong>
          <span>Своя каждому: «Дорогие Анна и Сергей», его стол и ответ за всю семью.</span>
        </div>
      </div>
      <p className={styles.modesNote}>
        Можно сочетать: близким — именные, остальным — общую. Ответы по обеим ссылкам соберутся в
        одну таблицу.
      </p>

      <div className={styles.guestList}>
        <UsersRound aria-hidden size={18} />
        <div>
          <strong>Именные ссылки и рассадка</strong>
          <p>
            {guestsSiteId
              ? "Добавьте в список тех, кому нужна именная ссылка. Ссылки заработают после публикации, а список можно заполнить уже сейчас."
              : "Нужен только для именных ссылок — без него приглашение уйдёт по общей. Список можно заполнить уже сейчас: приглашение сохранится черновиком в кабинете, оплата нужна только для публикации."}
          </p>
          {guestsSiteId ? (
            <span className={styles.guestLinks}>
              {(
                [
                  ["guests", "Список гостей"],
                  ["seating", "Рассадка"],
                ] as const
              ).map(([page, label]) => (
                // The draft first gets the latest names and date, then the page opens.
                <button
                  disabled={isCreatingGuestList}
                  key={page}
                  onClick={() => void openPage(page)}
                  type="button"
                >
                  {label}
                  <ExternalLink aria-hidden size={12} />
                </button>
              ))}
            </span>
          ) : (
            <button
              className={styles.guestListButton}
              disabled={isCreatingGuestList}
              onClick={() => void openPage("guests")}
              type="button"
            >
              {isCreatingGuestList
                ? "Сохраняем черновик…"
                : isAuthenticated
                  ? "Добавить гостей"
                  : "Войти и добавить гостей"}
            </button>
          )}
        </div>
      </div>

      {/* Scrolls on its own when turned on (see onChange): turned off, the block is gone. */}
      <label className={toggleStyles.toggle} data-preview-section="">
        <span>
          <strong>Показывать гостю его стол</strong>
          <small>
            В именном приглашении появится блок «Ваш стол» со схемой зала. Столы расставляются в
            кабинете, в «Рассадке».
          </small>
        </span>
        <input
          checked={invite.showSeating === true}
          onChange={(event) => {
            const isOn = event.target.checked;

            setShowSeating(isOn);

            if (!isOn) {
              return;
            }

            // The block shows only on a guest's link: turn the sample guest on too.
            if (!previewGuest) {
              setPreviewGuest(createSampleGuest(name, salutation));
            }

            // It appears only after the next render; scroll once it is there.
            window.requestAnimationFrame(() =>
              window.requestAnimationFrame(() => scrollPreviewToSection(["seating"])),
            );
          }}
          type="checkbox"
        />
      </label>

      <div className={styles.preview}>
        <span className={styles.previewBadge}>Только предпросмотр · не сохраняется</span>
        <label className={toggleStyles.toggle}>
          <span>
            <strong>Показать как у гостя</strong>
            <small>Справа — приглашение глазами гостя с примером имени и стола</small>
          </span>
          <input
            checked={previewGuest !== null}
            onChange={(event) =>
              setPreviewGuest(event.target.checked ? createSampleGuest(name, salutation) : null)
            }
            type="checkbox"
          />
        </label>
        {previewGuest ? (
          <>
            <div className={textFieldStyles.field}>
              <span className={textFieldStyles.label}>Обращение</span>
              <div aria-label="Обращение" className={styles.salutations}>
                {INVITE_GUEST_SALUTATIONS.map((option) => (
                  <button
                    aria-pressed={salutation === option}
                    className={salutation === option ? styles.isActive : ""}
                    key={option}
                    onClick={() => setPreviewGuest(createSampleGuest(name, option))}
                    type="button"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <TextInput
              label="Имя гостя"
              onChange={(value) => setPreviewGuest(createSampleGuest(value, salutation))}
              value={name}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
