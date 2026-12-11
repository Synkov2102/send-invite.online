"use client";

import { Button, Checkbox, CheckboxGroup, Input, Radio, RadioGroup } from "@heroui/react";
import { useEffect, useId, useState } from "react";
import "@/styles/heroui.css";
import { formatDate, parseDate } from "@/lib/invite-date";
import type { InviteRsvpQuestion } from "@/lib/invite-state";
import { getGuestPersonLabel } from "@/lib/invite-guest-types";
import { useInviteGuest } from "./guest-context";
import styles from "./rsvp-form.module.css";

/** An answer that means «we are not coming», in the wording templates use. */
const DECLINE_ANSWER = /не\s+(смогу|сможем|приду|придём|придем|получится)/i;
/** «Буду с сопровождающим», «+1»: a yes that says more than a family's ticks do. */
const COMPANION_ANSWER = /сопровожда|\+\s*1|с\s+парой|с\s+партн/i;

/** Past the end of the RSVP day, by the guest's clock. */
function isRsvpDatePast(rsvpDate: string) {
  const end = new Date(`${rsvpDate}T23:59:59`);

  return !Number.isNaN(end.getTime()) && end.getTime() < Date.now();
}

type InvitationRsvpFormProps = Readonly<{
  className?: string;
  questions: InviteRsvpQuestion[];
  rsvpDate: string;
  siteId?: string;
  variant?: "alpine" | "vanilla" | "aqua";
}>;

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function InvitationRsvpForm({
  className,
  questions,
  rsvpDate,
  siteId,
  variant = "alpine",
}: InvitationRsvpFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const formId = useId();
  const guestContext = useInviteGuest();
  const guest = guestContext?.guest ?? null;
  const askAttendance = Boolean(guest && guest.people.length > 1);
  // Who of a family comes: ticked boxes. Kept in state so a «не сможем» answer
  // below can untick everyone, and the couple never sees «2 из 2» with a refusal.
  const [attending, setAttending] = useState<string[]>(
    () => guest?.response?.attendingPersonIds ?? guest?.people.map((person) => person.id) ?? [],
  );
  // The answer saved on this visit: the form says «Вы уже ответили» without a reload.
  const [savedResponse, setSavedResponse] = useState(guest?.response ?? null);
  // By the guest's clock, so only after mount: the server's may be a day behind or ahead.
  const [isDatePast, setIsDatePast] = useState(false);
  const hasRsvpDate = Boolean(rsvpDate) && !Number.isNaN(parseDate(rsvpDate).getTime());

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the guest's clock is known only in the browser
    setIsDatePast(hasRsvpDate && isRsvpDatePast(rsvpDate));
  }, [hasRsvpDate, rsvpDate]);
  // Answers are still taken after the date: don't promise a deadline that has passed.
  const deadlineHint = !hasRsvpDate
    ? ""
    : isDatePast
      ? "Срок ответа прошёл, но ответить или изменить ответ ещё можно."
      : `Ответ можно изменить до ${formatDate(rsvpDate)}`;
  // Personal links skip the name field; the numbering of later sections follows.
  const firstQuestionStep = guest ? (askAttendance ? 2 : 1) : 2;
  // A family already ticks who comes: the couple's «Сможете ли вы присутствовать?»
  // would ask it twice, so it is hidden and answered from the ticks.
  const attendanceQuestionIndex = askAttendance
    ? questions.findIndex(
        (question) =>
          question.type === "single" &&
          question.options.some((option) => DECLINE_ANSWER.test(option)) &&
          question.options.some((option) => !DECLINE_ANSWER.test(option)),
      )
    : -1;

  function getAttendanceAnswer() {
    const options = questions[attendanceQuestionIndex].options;

    if (attending.length === 0) {
      return options.find((option) => DECLINE_ANSWER.test(option))!;
    }

    const accepts = options.filter((option) => !DECLINE_ANSWER.test(option));

    return accepts.find((option) => !COMPANION_ANSWER.test(option)) ?? accepts[0];
  }

  function getSavedValues(questionIndex: number) {
    return guest?.response?.answers.find((answer) => answer.questionIndex === questionIndex)
      ?.values;
  }

  function getResponseKey() {
    const storageKey = `invite.rsvp.response.${siteId}`;
    const stored = window.localStorage.getItem(storageKey);

    if (stored) {
      return stored;
    }

    const responseKey = window.crypto.randomUUID();
    window.localStorage.setItem(storageKey, responseKey);

    return responseKey;
  }

  return (
    <form
      className={cx(
        styles.form,
        variant === "vanilla" ? styles.vanilla : variant === "aqua" ? styles.aqua : styles.alpine,
        className,
      )}
      onChange={() => {
        setError(null);
        setSubmitted(false);
      }}
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;

        const guestToken = guestContext?.token;

        // Editor preview: the sample guest has no token, the shared form no site.
        if (guestContext ? !guestToken : !siteId) {
          setSubmitted(true);
          return;
        }

        setError(null);
        setIsSubmitting(true);

        try {
          const formData = new FormData(form);
          const answers = questions.map((_, questionIndex) => ({
            questionIndex,
            values:
              questionIndex === attendanceQuestionIndex
                ? [getAttendanceAnswer()]
                : formData.getAll(`question-${questionIndex + 1}`).map((value) => String(value)),
          }));
          const endpoint = guestToken
            ? `/api/invites/${encodeURIComponent(guestToken)}/responses`
            : `/api/sites/${encodeURIComponent(siteId ?? "")}/responses`;
          const response = await fetch(endpoint, {
            body: JSON.stringify(
              guestToken
                ? {
                    answers,
                    attendingPersonIds: askAttendance ? attending : [],
                  }
                : {
                    answers,
                    guestName: String(formData.get("guestName") ?? ""),
                    responseKey: getResponseKey(),
                  },
            ),
            headers: {
              "Content-Type": "application/json",
            },
            method: "POST",
          });
          // A proxy error page is HTML: fall back to our own message, not a parser error.
          const result = (await response.json().catch(() => ({}))) as {
            error?: string;
            response?: NonNullable<typeof savedResponse>;
          };

          if (!response.ok) {
            throw new Error(result.error ?? "Не удалось сохранить ответ.");
          }

          if (result.response) {
            setSavedResponse(result.response);
          }

          setSubmitted(true);
        } catch (submitError) {
          setError(
            submitError instanceof Error ? submitError.message : "Не удалось сохранить ответ.",
          );
        } finally {
          setIsSubmitting(false);
        }
      }}
    >
      {guest ? (
        askAttendance ? (
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <span className={styles.step}>01</span>
              <div>
                <h3 id={`${formId}-attending`}>Кто сможет прийти?</h3>
                <p>Отметьте всех, кто будет на празднике</p>
              </div>
            </div>
            <CheckboxGroup
              aria-labelledby={`${formId}-attending`}
              className={styles.field}
              name="attending"
              onChange={setAttending}
              value={attending}
              variant="secondary"
            >
              <div className={styles.drinkGrid}>
                {guest.people.map((person, personIndex) => (
                  <Checkbox.Root
                    aria-label={getGuestPersonLabel(person.name, personIndex)}
                    className={cx(styles.option, styles.drinkOption)}
                    key={person.id}
                    value={person.id}
                    variant="secondary"
                  >
                    <Checkbox.Control className={styles.checkboxControl}>
                      <Checkbox.Indicator className={styles.checkboxIndicator}>
                        ✓
                      </Checkbox.Indicator>
                    </Checkbox.Control>
                    <Checkbox.Content className={styles.optionText}>
                      <strong>{getGuestPersonLabel(person.name, personIndex)}</strong>
                    </Checkbox.Content>
                  </Checkbox.Root>
                ))}
              </div>
            </CheckboxGroup>
          </section>
        ) : null
      ) : (
        <section className={styles.section}>
          <div className={styles.sectionHeading}>
            <span className={styles.step}>01</span>
            <div>
              <h3>Расскажите о себе</h3>
              <p>Чтобы мы правильно подписали ваше место</p>
            </div>
          </div>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Имя и фамилия</span>
            <Input
              autoComplete="name"
              className={styles.textInput}
              fullWidth
              name="guestName"
              placeholder="Например, Анна Иванова"
              required
              type="text"
              variant="secondary"
            />
          </label>
        </section>
      )}

      {questions.map((question, questionIndex) => {
        const questionId = `${formId}-question-${questionIndex}`;
        const name = `question-${questionIndex + 1}`;
        const savedValues = getSavedValues(questionIndex);

        if (questionIndex === attendanceQuestionIndex) {
          return null;
        }

        return (
          <section className={styles.section} key={questionId}>
            <div className={styles.sectionHeading}>
              <span className={styles.step}>
                {String(
                  questionIndex +
                    firstQuestionStep -
                    (attendanceQuestionIndex >= 0 && questionIndex > attendanceQuestionIndex
                      ? 1
                      : 0),
                ).padStart(2, "0")}
              </span>
              <div>
                <h3 id={questionId}>{question.title}</h3>
                <p>
                  {question.type === "multiple"
                    ? "Можно выбрать несколько вариантов"
                    : "Выберите один вариант"}
                </p>
              </div>
            </div>
            {question.type === "multiple" ? (
              <CheckboxGroup
                aria-labelledby={questionId}
                className={styles.field}
                defaultValue={savedValues}
                name={name}
                variant="secondary"
              >
                <div className={styles.drinkGrid}>
                  {question.options.map((option, optionIndex) => (
                    <Checkbox.Root
                      className={cx(styles.option, styles.drinkOption)}
                      key={`${option}-${optionIndex}`}
                      value={option}
                      variant="secondary"
                    >
                      <Checkbox.Control className={styles.checkboxControl}>
                        <Checkbox.Indicator className={styles.checkboxIndicator}>
                          ✓
                        </Checkbox.Indicator>
                      </Checkbox.Control>
                      <Checkbox.Content className={styles.optionText}>
                        <strong>{option}</strong>
                      </Checkbox.Content>
                    </Checkbox.Root>
                  ))}
                </div>
              </CheckboxGroup>
            ) : (
              <RadioGroup
                aria-labelledby={questionId}
                className={styles.choiceGrid}
                defaultValue={savedValues?.[0]}
                isRequired
                name={name}
                onChange={(value) => {
                  // «К сожалению, не смогу» from a family means nobody comes.
                  if (askAttendance && DECLINE_ANSWER.test(value)) {
                    setAttending([]);
                  }
                }}
                variant="secondary"
              >
                {question.options.map((option, optionIndex) => (
                  <Radio.Root
                    className={styles.option}
                    key={`${option}-${optionIndex}`}
                    value={option}
                  >
                    <Radio.Control className={styles.radioControl}>
                      <Radio.Indicator className={styles.radioIndicator}>
                        <span />
                      </Radio.Indicator>
                    </Radio.Control>
                    <Radio.Content className={styles.optionText}>
                      <strong>{option}</strong>
                    </Radio.Content>
                  </Radio.Root>
                ))}
              </RadioGroup>
            )}
          </section>
        );
      })}

      <label className={styles.consent}>
        <input required type="checkbox" />
        <span>
          Я согласен(на) на{" "}
          <a href="/privacy" rel="noreferrer" target="_blank">
            обработку персональных данных
          </a>
        </span>
      </label>

      <footer className={styles.footer}>
        <Button className={styles.submit} isDisabled={isSubmitting} type="submit" variant="primary">
          <span>Отправить ответ</span>
          <span aria-hidden="true">→</span>
        </Button>
        {savedResponse || deadlineHint ? (
          <p className={styles.helper}>
            {savedResponse ? "Вы уже ответили." : ""}
            {savedResponse && deadlineHint ? " " : ""}
            {deadlineHint}
          </p>
        ) : null}
        {error ? (
          <p className={styles.status} role="alert">
            {error}
          </p>
        ) : null}
        <p className={styles.status} hidden={!submitted} role="status">
          Спасибо! Ваш ответ сохранен. До встречи на празднике!
        </p>
      </footer>
    </form>
  );
}
