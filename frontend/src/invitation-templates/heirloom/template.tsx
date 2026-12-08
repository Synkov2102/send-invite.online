"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { ArrowUp, MapPin } from "lucide-react";
import { getReadableInk } from "@/components/hall-3d/hall-3d-theme";
import { formatDate, formatInviteDate, getMonthCalendar, parseDate } from "@/lib/invite-date";
import { getYandexMapsUrl } from "@/lib/invite-map";
import type { InviteState } from "@/lib/invite-state";
import type { InviteVars } from "@/lib/invite-theme";
import { getSafeHttpUrl } from "@/lib/safe-url";
import {
  GuestGreeting,
  InvitationAdditionalInfoBlock,
  InvitationDressCodeBlock,
  InvitationGroupChatBlock,
  InvitationGuestSeat,
  InvitationMusicPlayer,
  InvitationRsvpForm,
  useScrollReveal,
} from "@/invitation-templates/components";
import styles from "./template.module.css";

type HeirloomTemplateProps = {
  coverImage: string;
  invite: InviteState;
  inviteVars: InviteVars;
  portraitImage: string;
  siteId?: string;
  venueImage: string;
};

type HeirloomStyle = CSSProperties & {
  "--heirloom-accent": string;
  "--heirloom-accent-text": string;
  "--heirloom-bg": string;
  "--heirloom-ink": string;
  "--heirloom-line": string;
  "--heirloom-linen-accent": string;
  "--heirloom-linen-ink": string;
  "--heirloom-muted": string;
  "--heirloom-on-accent": string;
  "--heirloom-on-bg": string;
  "--heirloom-paper": string;
};

/* Хрустальные подвески люстры, на которых вспыхивают блики: [left, top] в процентах. */
const sparks = [
  [50, 96],
  [14, 78],
  [86, 78],
  [36, 85],
  [64, 85],
] as const;

/* Салфетка — фотография: она светлая в любой палитре. */
const linen = "#f8f6f1";

const weekdays = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

/* Исходные размеры вырезанных предметов (по ним next/image держит пропорции) и ширина на странице. */
const decor = {
  brooch: { height: 243, sizes: "62px", width: 240 },
  chandelier: { height: 810, sizes: "(max-width: 640px) 56vw, 360px", width: 800 },
  flower: { height: 889, sizes: "(max-width: 640px) 34vw, 218px", width: 560 },
  frame: { height: 1220, sizes: "(max-width: 640px) 72vw, 420px", width: 800 },
  pearls: { height: 612, sizes: "(max-width: 480px) 48vw, 230px", width: 640 },
  tray: { height: 1352, sizes: "(max-width: 640px) 100vw, 640px", width: 900 },
  watch: { height: 1051, sizes: "(max-width: 640px) 40vw, 256px", width: 560 },
} as const;

/* В крупном наборе «г.» после года лишнее. */
function formatLongDate(value: string) {
  return formatDate(value).replace(/\s?г\.$/, "");
}

/* Снимки у подноса мельче портретов в рамах. */
const snapshotSizes = "(max-width: 640px) 60vw, 380px";

/* Самое длинное неразрывное слово в именах: по нему уменьшается кегль обложки.
   Заглавные после первой буквы шире строчных, поэтому весят больше. */
function getLongestNamePart(...names: string[]) {
  const parts = names.join(" ").match(/[^\s-]+-?/g) ?? [];

  return Math.max(
    1,
    ...parts.map((part) => part.length + (part.slice(1).match(/\p{Lu}/gu)?.length ?? 0) * 0.4),
  );
}

function isRuntimeImageSource(src: string) {
  return src.startsWith("data:") || src.startsWith("/api/");
}

function createHeirloomStyle(inviteVars: InviteVars): HeirloomStyle {
  const accent = inviteVars["--invite-accent"];
  const background = inviteVars["--invite-bg"];
  const paper = inviteVars["--invite-surface"];

  return {
    ...inviteVars,
    "--heirloom-accent": accent,
    "--heirloom-accent-text": getReadableInk(paper, accent),
    "--heirloom-bg": background,
    "--heirloom-ink": inviteVars["--invite-ink"],
    "--heirloom-line": inviteVars["--invite-line"],
    "--heirloom-linen-accent": getReadableInk(linen, accent),
    "--heirloom-linen-ink": getReadableInk(linen, inviteVars["--invite-ink"]),
    "--heirloom-muted": inviteVars["--invite-muted"],
    "--heirloom-on-accent": getReadableInk(accent, paper),
    "--heirloom-on-bg": getReadableInk(background, inviteVars["--invite-photo-text"]),
    "--heirloom-paper": paper,
  };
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
      src={`/images/heirloom-silver/${name}.webp`}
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

/* Снимок лежит под рамой: его край прячется под багетом, поэтому щелей не видно. */
function FramedPhoto({
  alt,
  className,
  priority = false,
  src,
}: Readonly<{ alt: string; className: string; priority?: boolean; src: string }>) {
  return (
    <figure className={`${styles.framed} ${className}`}>
      <div>
        <Photo alt={alt} priority={priority} src={src} />
      </div>
      <Decor className={styles.frameImage} name="frame" priority={priority} />
    </figure>
  );
}

export default function HeirloomTemplate({
  coverImage,
  invite,
  inviteVars,
  portraitImage,
  siteId,
  venueImage,
}: HeirloomTemplateProps) {
  const mapUrl = getYandexMapsUrl(invite.mapUrl);
  const locationAddress = [invite.city.trim(), invite.address.trim()].filter(Boolean).join(", ");
  const couple = `${invite.groom} и ${invite.bride}`;
  const calendar = getMonthCalendar(invite.date);
  const eventDateTime = invite.time ? `${invite.date}T${invite.time}` : invite.date;
  const eventDay = parseDate(invite.date).getDate();
  const hasInfo = invite.showAdditionalInfo && Boolean(invite.additionalInfo.trim());
  const hasChat = invite.showGroupChat && Boolean(getSafeHttpUrl(invite.groupChatUrl));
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
        id="heirloom-top"
        ref={shellRef}
        style={createHeirloomStyle(inviteVars)}
      >
        <section className={`${styles.hero} ${styles.dark}`} data-invite-section="hero">
          <i aria-hidden className={styles.cornerLeft} />
          <i aria-hidden className={styles.cornerRight} />
          <div aria-hidden className={styles.lamp}>
            <Decor className={styles.chandelier} name="chandelier" priority />
            <i className={styles.flames} />
            {sparks.map(([left, top], index) => (
              <i
                className={styles.spark}
                key={index}
                style={{ animationDelay: `${index * 1.3}s`, left: `${left}%`, top: `${top}%` }}
              />
            ))}
          </div>
          <h1
            className={styles.names}
            style={
              { "--name-length": getLongestNamePart(invite.groom, invite.bride) } as CSSProperties
            }
          >
            <span>{invite.groom}</span>
            <span>{invite.bride}</span>
          </h1>
          <FramedPhoto alt={couple} className={styles.heroFrame} priority src={coverImage} />
        </section>

        <section
          className={`${styles.greeting} ${styles.light}`}
          data-reveal
          data-invite-section="greeting"
        >
          <Decor className={styles.brooch} name="brooch" />
          <h2 className={styles.title}>
            <GuestGreeting>Дорогие гости</GuestGreeting>
          </h2>
          <p>{invite.lead}</p>
          <Decor className={styles.greetingFlower} name="flower" />
        </section>

        <section className={styles.when} data-reveal data-invite-section="date">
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
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {calendar.length > 0 ? (
            <time className={styles.eventDate} dateTime={eventDateTime}>
              <span>{formatInviteDate(invite.date, { weekday: "long" })}</span> <b>{eventDay}</b>{" "}
              <i>{formatLongDate(invite.date).replace(/^\d+\s/, "")}</i>{" "}
              {invite.time ? <strong>{invite.time}</strong> : null}
            </time>
          ) : null}
        </section>

        {invite.showSchedule ? (
          <section
            className={`${styles.program} ${styles.dark}`}
            data-reveal
            data-invite-section="schedule"
          >
            <Decor className={styles.watch} name="watch" />
            <h2 className={styles.title}>Программа</h2>
            <ol>
              {invite.schedule.map((item, index) => (
                <li data-reveal key={`${item.time}-${index}`}>
                  <time>{item.time}</time>
                  <h3>{item.title}</h3>
                  {item.description ? <p>{item.description}</p> : null}
                </li>
              ))}
            </ol>
            {/* На короткой программе нитке не хватает места под часами. */}
            {invite.schedule.length > 3 ? (
              <Decor className={styles.programPearls} name="pearls" />
            ) : null}
          </section>
        ) : null}

        <section
          className={`${styles.where} ${styles.light}`}
          data-reveal
          data-invite-section="location"
        >
          <h2 className={styles.title}>Место встречи</h2>
          <div className={styles.table}>
            <Decor className={styles.tray} name="tray" />
            <div className={styles.venueCard}>
              <h3>{invite.venue}</h3>
              {locationAddress ? <address>{locationAddress}</address> : null}
              {mapUrl ? (
                <a href={mapUrl} rel="noreferrer" target="_blank">
                  <MapPin aria-hidden size={14} /> Карта
                </a>
              ) : null}
            </div>
            <span aria-hidden className={styles.bow}>
              <i />
            </span>
          </div>
          <div className={styles.snapshots}>
            <figure className={styles.couplePhoto}>
              <div>
                <Photo alt={couple} sizes={snapshotSizes} src={coverImage} />
              </div>
            </figure>
            <figure className={styles.venuePhoto}>
              <div>
                <Photo
                  alt={`Место проведения — ${invite.venue}`}
                  sizes={snapshotSizes}
                  src={venueImage}
                />
              </div>
            </figure>
          </div>
        </section>
        <InvitationGuestSeat />

        {invite.showDressCode ? (
          <section
            className={`${styles.dress} ${styles.dark}`}
            data-reveal
            data-invite-section="dress-code"
          >
            <InvitationDressCodeBlock
              className={styles.sharedBlock}
              colors={invite.dressCodeColors}
              text={invite.dressCode}
              variant="aqua"
            />
          </section>
        ) : null}

        {hasInfo || hasChat ? (
          <section
            className={`${styles.details} ${styles.dark}`}
            data-reveal
            data-invite-section="chat info"
          >
            <div className={styles.note}>
              <Decor className={styles.noteBrooch} name="brooch" />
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
          </section>
        ) : null}

        {invite.showRsvp ? (
          <section
            className={`${styles.rsvp} ${styles.light}`}
            data-reveal
            data-invite-section="rsvp"
            id="rsvp"
          >
            <h2 className={styles.title}>Ждём ответа</h2>
            <p>{invite.rsvpText}</p>
            <time dateTime={invite.rsvpDate}>
              Ответьте до{" "}
              <b>{formatInviteDate(invite.rsvpDate, { day: "numeric", month: "long" })}</b>
            </time>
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
          <p className={styles.title}>До встречи</p>
          <div className={styles.closingScene}>
            <FramedPhoto alt={couple} className={styles.closingFrame} src={portraitImage} />
            <Decor className={styles.closingFlower} name="flower" />
          </div>
          <h2>
            <span>{invite.groom}</span> <i>&</i> <span>{invite.bride}</span>
          </h2>
          <time dateTime={invite.date}>{formatLongDate(invite.date)}</time>
          <a href="#heirloom-top">
            <ArrowUp aria-hidden size={14} /> Наверх
          </a>
        </section>
      </article>
    </>
  );
}
