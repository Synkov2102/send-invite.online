"use client";

import Image from "next/image";
import { useId, type CSSProperties } from "react";
import { MapPin, Rewind } from "lucide-react";
import { getReadableInk } from "@/components/hall-3d/hall-3d-theme";
import { formatDate, formatInviteDate, getMonthCalendar, parseDate } from "@/lib/invite-date";
import { getYandexMapsUrl } from "@/lib/invite-map";
import type { InviteState } from "@/lib/invite-state";
import type { InviteVars } from "@/lib/invite-theme";
import { getSafeHttpUrl } from "@/lib/safe-url";
import {
  getNameFitStyle,
  GuestGreeting,
  InvitationAdditionalInfoBlock,
  InvitationDressCodeBlock,
  InvitationGroupChatBlock,
  InvitationGuestSeat,
  InvitationMusicPlayer,
  InvitationRsvpForm,
  useScrollReveal,
} from "@/invitation-templates/components";
import { DiscoSphere } from "./disco-sphere";
import styles from "./template.module.css";

type NinetiesTemplateProps = {
  coverImage: string;
  invite: InviteState;
  inviteVars: InviteVars;
  portraitImage: string;
  siteId?: string;
  venueImage: string;
};

type NinetiesStyle = CSSProperties & Record<`--nineties-${string}`, string>;

type Rgb = readonly [number, number, number];

const weekdays = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

/* Исходные размеры вырезанных предметов (по ним next/image держит пропорции) и ширина на странице. */
const decor = {
  calendar: { height: 1088, sizes: "(max-width: 640px) 74vw, 340px", width: 700 },
  cassette: { height: 612, sizes: "(max-width: 640px) 84vw, 540px", width: 1000 },
  disco: { height: 858, sizes: "(max-width: 640px) 24vw, 150px", width: 520 },
  pager: { height: 582, sizes: "(max-width: 640px) 64vw, 340px", width: 900 },
  pencil: { height: 51, sizes: "(max-width: 640px) 70vw, 450px", width: 1000 },
  roses: { height: 1084, sizes: "(max-width: 640px) 40vw, 256px", width: 560 },
  tv: { height: 1121, sizes: "(max-width: 640px) 92vw, 590px", width: 1000 },
} as const;

/* Блики на зеркальном шаре: [left, top] в процентах картинки. */
const sparks = [
  [34, 66],
  [68, 72],
  [52, 88],
  [40, 80],
] as const;

const snapshotSizes = "(max-width: 640px) 60vw, 380px";

function isRuntimeImageSource(src: string) {
  return src.startsWith("data:") || src.startsWith("/api/");
}

function parseHex(value: string, fallback: Rgb): Rgb {
  const hex = value.trim().replace(/^#/, "");
  const full = hex.length === 3 ? [...hex].map((char) => char + char).join("") : hex;

  if (!/^[\da-f]{6}$/i.test(full)) {
    return fallback;
  }

  return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16)) as unknown as Rgb;
}

function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  return from.map((channel, index) => channel + (to[index] - channel) * amount) as unknown as Rgb;
}

/*
 * Ковёр лежит в оттенках серого, палитра перекрашивает его градиентной картой:
 * тени — почти чёрный цвет фона, поле — сам фон, узор — кремовый цвет текста на фоне.
 */
function getCarpetStops(inviteVars: InviteVars) {
  const background = parseHex(inviteVars["--invite-bg"], [124, 29, 27]);
  const cream = parseHex(inviteVars["--invite-photo-text"], [251, 239, 216]);
  const black: Rgb = [14, 9, 8];

  return [
    mix(background, black, 0.78),
    mix(background, black, 0.5),
    mix(background, black, 0.14),
    background,
    mix(background, cream, 0.36),
    mix(background, cream, 0.82),
    cream,
  ];
}

function CarpetFilter({ id, inviteVars }: Readonly<{ id: string; inviteVars: InviteVars }>) {
  const stops = getCarpetStops(inviteVars);
  const table = (channel: number) =>
    stops.map((stop) => (stop[channel] / 255).toFixed(3)).join(" ");

  return (
    <svg aria-hidden className={styles.defs} focusable="false">
      <filter colorInterpolationFilters="sRGB" id={id}>
        <feColorMatrix
          type="matrix"
          values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"
        />
        <feComponentTransfer>
          <feFuncR tableValues={table(0)} type="table" />
          <feFuncG tableValues={table(1)} type="table" />
          <feFuncB tableValues={table(2)} type="table" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}

function createNinetiesStyle(inviteVars: InviteVars, filterId: string): NinetiesStyle {
  const accent = inviteVars["--invite-accent"];
  const background = inviteVars["--invite-bg"];
  const paper = inviteVars["--invite-surface"];

  return {
    ...inviteVars,
    "--nineties-accent": accent,
    "--nineties-accent-text": getReadableInk(paper, accent),
    "--nineties-bg": background,
    "--nineties-carpet": `url("#${filterId}")`,
    "--nineties-ink": inviteVars["--invite-ink"],
    "--nineties-line": inviteVars["--invite-line"],
    "--nineties-muted": inviteVars["--invite-muted"],
    "--nineties-on-accent": getReadableInk(accent, paper),
    "--nineties-on-bg": getReadableInk(background, inviteVars["--invite-photo-text"]),
    "--nineties-paper": paper,
  };
}

/* В крупном наборе «г.» после года лишнее. */
function formatLongDate(value: string) {
  return formatDate(value).replace(/\s?г\.$/, "");
}

/* Пустая строка у parseDate — сегодняшний день, а не «нет даты». */
function hasValidDate(value: string) {
  return Boolean(value) && !Number.isNaN(parseDate(value).getTime());
}

/* Дата как у мыльницы в углу кадра: «21 8 '27». */
function getFilmStamp(value: string) {
  const date = parseDate(value);

  if (!hasValidDate(value)) {
    return "";
  }

  return `${date.getDate()} ${date.getMonth() + 1} '${String(date.getFullYear()).slice(-2)}`;
}

function Decor({
  className,
  name,
  priority = false,
}: Readonly<{ className: string; name: keyof typeof decor; priority?: boolean }>) {
  return (
    <Image
      alt=""
      aria-hidden
      className={className}
      height={decor[name].height}
      loading={priority ? "eager" : "lazy"}
      priority={priority}
      sizes={decor[name].sizes}
      src={`/images/nineties-carpet/${name}.webp`}
      width={decor[name].width}
    />
  );
}

function Photo({
  alt,
  priority = false,
  sizes = "(max-width: 640px) 80vw, 480px",
  src,
}: Readonly<{ alt: string; priority?: boolean; sizes?: string; src: string }>) {
  return (
    <Image
      alt={alt}
      fill
      loading={priority ? "eager" : "lazy"}
      priority={priority}
      sizes={sizes}
      src={src}
      unoptimized={isRuntimeImageSource(src)}
    />
  );
}

const leafMonth = new Intl.DateTimeFormat("ru-RU", { month: "long" });
const leafWeekday = new Intl.DateTimeFormat("ru-RU", { weekday: "long" });

/* Лицо листка отрывного календаря: месяц, крупное число и день недели.
   Красным, как в настоящих календарях, печатаются выходные и праздник — день свадьбы. */
function LeafFace({ date, holiday = false }: Readonly<{ date: Date; holiday?: boolean }>) {
  const red = holiday || date.getDay() === 0 || date.getDay() === 6;

  return (
    <>
      <span>{leafMonth.format(date)}</span>
      <b data-red={red || undefined}>{date.getDate()}</b>
      <span>{leafWeekday.format(date)}</span>
    </>
  );
}

/* Отпечаток из фотоателье: белые поля, оранжевая дата в углу, полоска скотча сверху. */
function FilmPrint({
  alt,
  className,
  sizes = snapshotSizes,
  src,
  stamp,
}: Readonly<{ alt: string; className: string; sizes?: string; src: string; stamp: string }>) {
  return (
    <figure className={`${styles.print} ${className}`}>
      <div>
        <Photo alt={alt} sizes={sizes} src={src} />
        {stamp ? (
          <span aria-hidden className={styles.stamp}>
            {stamp}
          </span>
        ) : null}
      </div>
    </figure>
  );
}

/* Край ковра с бахромой: висит над соседней светлой секцией. */
function Fringe() {
  return (
    <>
      <i aria-hidden className={styles.fringeTop} />
      <i aria-hidden className={styles.fringeBottom} />
    </>
  );
}

export default function NinetiesTemplate({
  coverImage,
  invite,
  inviteVars,
  portraitImage,
  siteId,
  venueImage,
}: NinetiesTemplateProps) {
  const filterId = `nineties-carpet-${useId().replace(/[^\w-]/g, "")}`;
  const mapUrl = getYandexMapsUrl(invite.mapUrl);
  const locationAddress = [invite.city.trim(), invite.address.trim()].filter(Boolean).join(", ");
  const couple = `${invite.groom} и ${invite.bride}`;
  const calendar = getMonthCalendar(invite.date);
  const eventDate = parseDate(invite.date);
  const hasDate = hasValidDate(invite.date);
  const eventDateTime = hasDate && invite.time ? `${invite.date}T${invite.time}` : invite.date;
  const eventDay = eventDate.getDate();
  const stamp = getFilmStamp(invite.date);
  const hasRsvpDate = hasValidDate(invite.rsvpDate);
  const pagerDeadline = hasRsvpDate
    ? `до ${formatInviteDate(invite.rsvpDate, { day: "2-digit", month: "2-digit" })}`
    : "ждём ответ";
  const hasInfo = invite.showAdditionalInfo && Boolean(invite.additionalInfo.trim());
  const hasChat = invite.showGroupChat && Boolean(getSafeHttpUrl(invite.groupChatUrl));
  const nameFit = getNameFitStyle([invite.groom, invite.bride]);
  const shellRef = useScrollReveal(invite);

  return (
    <>
      <InvitationMusicPlayer
        enabled={invite.musicEnabled}
        title={invite.musicTitle}
        url={invite.musicUrl}
      />
      <article
        className={styles.shell}
        id="nineties-top"
        ref={shellRef}
        style={createNinetiesStyle(inviteVars, filterId)}
      >
        <CarpetFilter id={filterId} inviteVars={inviteVars} />

        <section className={`${styles.hero} ${styles.dark}`} data-invite-section="hero">
          <i aria-hidden className={styles.carpet} />
          <i aria-hidden className={styles.lights} />
          <div aria-hidden className={styles.disco}>
            <Decor className={styles.discoBall} name="disco" priority />
            <DiscoSphere className={styles.discoSphere} />
            {sparks.map(([left, top], index) => (
              <i
                className={styles.spark}
                key={index}
                style={{ animationDelay: `${index * 1.6}s`, left: `${left}%`, top: `${top}%` }}
              />
            ))}
          </div>
          <h1 className={styles.names} style={nameFit}>
            <span>{invite.groom}</span>
            <i>и</i>
            <span>{invite.bride}</span>
          </h1>
          <figure className={styles.tv}>
            <div className={styles.screen}>
              <div className={styles.screenContent}>
                <Photo
                  alt={couple}
                  priority
                  sizes="(max-width: 640px) 70vw, 440px"
                  src={coverImage}
                />
                <span aria-hidden className={styles.osd}>
                  ▶ PLAY
                </span>
                {stamp ? (
                  <span aria-hidden className={styles.stamp}>
                    {stamp}
                  </span>
                ) : null}
              </div>
            </div>
            <Decor className={styles.tvImage} name="tv" priority />
          </figure>
          <time className={styles.heroDate} dateTime={eventDateTime}>
            {formatLongDate(invite.date)}
          </time>
          <Fringe />
        </section>

        <section
          className={`${styles.greeting} ${styles.light}`}
          data-reveal
          data-invite-section="greeting"
        >
          <h2 className={styles.title}>
            <GuestGreeting>Дорогие гости</GuestGreeting>
          </h2>
          <p>{invite.lead}</p>
          <Decor className={styles.roses} name="roses" />
        </section>
        <InvitationGuestSeat className={`${styles.seating} ${styles.light}`} />

        <section
          className={`${styles.when} ${styles.light}`}
          data-reveal
          data-invite-section="date"
        >
          <h2 className={styles.title}>{formatInviteDate(invite.date, { month: "long" })}</h2>
          {calendar.length > 0 ? (
            <div className={styles.calendar}>
              <table aria-label={formatDate(invite.date)}>
                <thead>
                  <tr>
                    {weekdays.map((weekday) => (
                      <th key={weekday} scope="col">
                        {weekday}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {calendar.map((week, weekIndex) => (
                    <tr key={weekIndex}>
                      {week.map((day, dayIndex) => (
                        <td
                          aria-current={day === eventDay ? "date" : undefined}
                          className={day === eventDay ? styles.eventDay : undefined}
                          key={dayIndex}
                        >
                          <span>{day}</span>
                          {day === eventDay ? (
                            <svg aria-hidden viewBox="0 0 60 44">
                              <path d="M37 6C25 2 7 7 4 20c-3 13 13 20 28 19 15-1 25-8 24-19C55 9 41 3 26 6" />
                            </svg>
                          ) : null}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {hasDate ? (
            <div className={styles.tearOff}>
              <Decor className={styles.calendarImage} name="calendar" />
              <time className={styles.leaf} dateTime={eventDateTime}>
                <LeafFace date={eventDate} holiday />
                <small>
                  {eventDate.getFullYear()}
                  {invite.time ? ` · начало в ${invite.time}` : ""}
                </small>
                <em>День свадьбы</em>
              </time>
              <span aria-hidden className={styles.leafGone}>
                <LeafFace
                  date={
                    new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate() - 1)
                  }
                />
              </span>
            </div>
          ) : null}
        </section>

        {invite.showSchedule ? (
          <section
            className={`${styles.program} ${styles.dark}`}
            data-reveal
            data-invite-section="schedule"
          >
            <i aria-hidden className={styles.carpet} />
            <h2 className={styles.title}>Программа</h2>
            <div aria-hidden className={styles.tape}>
              <Decor className={styles.cassette} name="cassette" />
              <i className={`${styles.reel} ${styles.reelLeft}`} />
              <i className={`${styles.reel} ${styles.reelRight}`} />
              <p className={styles.tapeLabel} style={nameFit}>
                <b>А</b>
                <span>
                  {invite.groom} + {invite.bride}
                </span>
              </p>
              <Decor className={styles.pencil} name="pencil" />
            </div>
            <div className={styles.jcard}>
              <p aria-hidden className={styles.jcardHead}>
                <b>A</b>
                <span>
                  Сторона А<small>Type I · Normal · 90 min</small>
                </span>
              </p>
              <ol className={styles.tracks}>
                {invite.schedule.map((item, index) => (
                  <li data-reveal key={`${item.time}-${index}`}>
                    <span aria-hidden>{String(index + 1).padStart(2, "0")}</span>
                    <time>{item.time}</time>
                    <h3>{item.title}</h3>
                    {item.description ? <p>{item.description}</p> : null}
                  </li>
                ))}
              </ol>
              <p aria-hidden className={styles.spine}>
                <span>
                  {invite.groom} + {invite.bride}
                </span>
                {hasDate ? (
                  <time>
                    {formatInviteDate(invite.date, {
                      day: "2-digit",
                      month: "2-digit",
                      year: "2-digit",
                    })}
                  </time>
                ) : null}
              </p>
            </div>
            <Fringe />
          </section>
        ) : null}

        <section
          className={`${styles.where} ${styles.light}`}
          data-reveal
          data-invite-section="location"
        >
          <h2 className={styles.title}>Место встречи</h2>
          <div className={styles.venueCard}>
            <h3>{invite.venue}</h3>
            {locationAddress ? <address>{locationAddress}</address> : null}
            {mapUrl ? (
              <a href={mapUrl} rel="noreferrer" target="_blank">
                <MapPin aria-hidden size={16} /> Карта
              </a>
            ) : null}
          </div>
          <div className={styles.snapshots}>
            <FilmPrint alt={couple} className={styles.couplePrint} src={coverImage} stamp={stamp} />
            <FilmPrint
              alt={`Место проведения — ${invite.venue}`}
              className={styles.venuePrint}
              src={venueImage}
              stamp={stamp}
            />
          </div>
        </section>

        {invite.showDressCode ? (
          <section
            className={`${styles.dress} ${styles.dark}`}
            data-reveal
            data-invite-section="dress-code"
          >
            <i aria-hidden className={styles.carpet} />
            <InvitationDressCodeBlock
              className={styles.sharedBlock}
              colors={invite.dressCodeColors}
              text={invite.dressCode}
              variant="aqua"
            />
            <Fringe />
          </section>
        ) : null}

        {hasInfo || hasChat ? (
          <section
            className={`${styles.details} ${styles.dark}`}
            data-reveal
            data-invite-section="chat info"
          >
            <i aria-hidden className={styles.carpet} />
            <div className={styles.note}>
              <InvitationAdditionalInfoBlock
                className={styles.sharedBlock}
                show={hasInfo}
                text={invite.additionalInfo}
                title="Пожелания"
                variant="aqua"
              />
              <InvitationGroupChatBlock
                className={styles.sharedBlock}
                show={hasChat}
                text={invite.groupChatText}
                url={invite.groupChatUrl}
                variant="aqua"
              />
            </div>
            <Fringe />
          </section>
        ) : null}

        {invite.showRsvp ? (
          <section
            className={`${styles.rsvp} ${styles.light}`}
            data-reveal
            data-invite-section="rsvp"
            id="rsvp"
          >
            <figure aria-hidden className={styles.pager}>
              <Decor className={styles.pagerImage} name="pager" />
              <span className={styles.lcd}>
                <span className={styles.lcdStill}>{pagerDeadline}</span>
                <span className={styles.ticker}>
                  {hasRsvpDate ? `Ответьте ${pagerDeadline}` : "Ждём ваш ответ"} · {couple}
                </span>
              </span>
            </figure>
            <h2 className={styles.title}>Ждём ответа</h2>
            <p>{invite.rsvpText}</p>
            {hasRsvpDate ? (
              <time dateTime={invite.rsvpDate}>
                Ответьте до{" "}
                <b>{formatInviteDate(invite.rsvpDate, { day: "numeric", month: "long" })}</b>
              </time>
            ) : null}
            <InvitationRsvpForm
              className={styles.rsvpForm}
              questions={invite.rsvpQuestions}
              rsvpDate={invite.rsvpDate}
              siteId={siteId}
              variant="aqua"
            />
          </section>
        ) : null}

        <section
          className={`${styles.closing} ${styles.dark}`}
          data-reveal
          data-invite-section="portrait"
        >
          <i aria-hidden className={styles.carpet} />
          <p className={styles.title}>До встречи</p>
          <div className={styles.closingScene}>
            <FilmPrint
              alt={couple}
              className={styles.portraitPrint}
              sizes="(max-width: 640px) 70vw, 420px"
              src={portraitImage}
              stamp={stamp}
            />
            <Decor className={styles.closingFlowers} name="roses" />
          </div>
          <h2 style={nameFit}>
            <span>{invite.groom}</span> <i>и</i> <span>{invite.bride}</span>
          </h2>
          <time dateTime={invite.date}>{formatLongDate(invite.date)}</time>
          <a href="#nineties-top">
            <Rewind aria-hidden size={16} /> Перемотать в начало
          </a>
          <Fringe />
        </section>
      </article>
    </>
  );
}
