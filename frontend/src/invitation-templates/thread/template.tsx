"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { ArrowUp, MapPin } from "lucide-react";
import { getReadableInk } from "@/components/hall-3d/hall-3d-theme";
import { formatDate, formatInviteDate } from "@/lib/invite-date";
import { getYandexMapsUrl } from "@/lib/invite-map";
import type { InviteState } from "@/lib/invite-state";
import type { InviteVars } from "@/lib/invite-theme";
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

type ThreadTemplateProps = {
  calendarDays: Array<{ day: number; label: string; selected: boolean }>;
  coverImage: string;
  invite: InviteState;
  inviteVars: InviteVars;
  portraitImage: string;
  siteId?: string;
  venueImage: string;
};

type ThreadStyle = CSSProperties & {
  "--thread-accent": string;
  "--thread-accent-text": string;
  "--thread-bg": string;
  "--thread-ink": string;
  "--thread-line": string;
  "--thread-muted": string;
  "--thread-on-bg": string;
  "--thread-paper": string;
};

function isRuntimeImageSource(src: string) {
  return src.startsWith("data:") || src.startsWith("/api/");
}

function createThreadStyle(inviteVars: InviteVars): ThreadStyle {
  return {
    ...inviteVars,
    "--thread-accent": inviteVars["--invite-accent"],
    /* Мелкий текст акцентным цветом и текст на цветном фоне должны читаться в любой палитре:
       на светлых (Aqua Splash) белый и яркий акцент не дотягивают до контраста 4.5. */
    "--thread-accent-text": getReadableInk(
      inviteVars["--invite-surface"],
      inviteVars["--invite-accent"],
    ),
    "--thread-bg": inviteVars["--invite-bg"],
    "--thread-ink": inviteVars["--invite-ink"],
    "--thread-line": inviteVars["--invite-line"],
    "--thread-muted": inviteVars["--invite-muted"],
    "--thread-on-bg": getReadableInk(inviteVars["--invite-bg"], inviteVars["--invite-photo-text"]),
    "--thread-paper": inviteVars["--invite-surface"],
  };
}

/* Нить — маска из рукописной линии: цвет ей задаёт палитра, а «прорисовку» слева направо
   делает clip-path, поэтому одна картинка работает на любой палитре. */
function Thread({ className }: Readonly<{ className?: string }>) {
  return <span aria-hidden className={`${styles.thread} ${className ?? ""}`} />;
}

function Photo({
  alt,
  priority = false,
  src,
}: Readonly<{
  alt: string;
  priority?: boolean;
  src: string;
}>) {
  return (
    <Image
      alt={alt}
      fill
      loading={priority ? "eager" : "lazy"}
      priority={priority}
      sizes="(max-width: 720px) 100vw, 640px"
      src={src}
      unoptimized={isRuntimeImageSource(src)}
    />
  );
}

export default function ThreadTemplate({
  calendarDays,
  coverImage,
  invite,
  inviteVars,
  portraitImage,
  siteId,
  venueImage,
}: ThreadTemplateProps) {
  const mapUrl = getYandexMapsUrl(invite.mapUrl);
  const locationAddress = [invite.city.trim(), invite.address.trim()].filter(Boolean).join(", ");
  const month = formatInviteDate(invite.date, { month: "long" });
  const selectedIndex = calendarDays.findIndex((item) => item.selected);
  /* В полосе всегда три дня: накануне, праздник и следующий. */
  const strip =
    selectedIndex >= 0 ? calendarDays.slice(Math.max(0, selectedIndex - 1), selectedIndex + 2) : [];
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
        id="thread-top"
        ref={shellRef}
        style={createThreadStyle(inviteVars)}
      >
        <section className={styles.hero} data-invite-section="hero">
          <Thread className={styles.heroCurl} />
          <h1 className={styles.names}>
            <span>{invite.groom}</span>
            <span>{invite.bride}</span>
          </h1>
          <figure className={styles.heroPhoto}>
            <div>
              <Photo alt={`${invite.groom} и ${invite.bride}`} priority src={coverImage} />
            </div>
          </figure>
        </section>

        <section className={styles.greeting} data-reveal data-invite-section="greeting">
          <Thread className={styles.greetingThread} />
          <h2>
            <GuestGreeting>Дорогие гости</GuestGreeting>
          </h2>
          <p>{invite.lead}</p>
        </section>

        <section className={styles.when} data-reveal data-invite-section="date">
          <Thread className={styles.whenThread} />
          <p className={styles.month}>{month}</p>
          {strip.length > 0 ? (
            <div className={styles.strip}>
              {strip.map((item) => (
                <div
                  className={item.selected ? styles.stripSelected : undefined}
                  key={`${item.label}-${item.day}`}
                >
                  <span>{item.label}</span>
                  <strong>{item.day}</strong>
                  {item.selected ? <i aria-hidden className={styles.circle} /> : null}
                </div>
              ))}
            </div>
          ) : null}
          <time dateTime={`${invite.date}T${invite.time}`}>
            {formatDate(invite.date)} · {invite.time}
          </time>
        </section>

        {invite.showSchedule ? (
          <section className={styles.program} data-reveal data-invite-section="schedule">
            <ol>
              {invite.schedule.map((item, index) => (
                <li key={`${item.time}-${index}`}>
                  <time>{item.time}</time>
                  <h3>{item.title}</h3>
                  {item.description ? <p>{item.description}</p> : null}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section className={styles.where} data-reveal data-invite-section="location">
          <figure className={styles.venuePhoto}>
            <Photo alt={`Место проведения — ${invite.venue}`} src={venueImage} />
          </figure>
          <div className={styles.venueCard}>
            <h2>Локация</h2>
            <h3>{invite.venue}</h3>
            {locationAddress ? <address>{locationAddress}</address> : null}
            {mapUrl ? (
              <a href={mapUrl} rel="noreferrer" target="_blank">
                <MapPin aria-hidden size={14} /> Карта
              </a>
            ) : null}
          </div>
        </section>
        <InvitationGuestSeat />

        {invite.showDressCode ? (
          <section className={styles.dress} data-reveal data-invite-section="dress-code">
            <Thread className={styles.dressThread} />
            <InvitationDressCodeBlock
              className={styles.sharedBlock}
              colors={invite.dressCodeColors}
              text={invite.dressCode}
              variant="aqua"
            />
          </section>
        ) : null}

        {invite.showAdditionalInfo || invite.showGroupChat ? (
          <section className={styles.details} data-reveal data-invite-section="chat info">
            <InvitationAdditionalInfoBlock
              className={styles.sharedBlock}
              show={invite.showAdditionalInfo}
              text={invite.additionalInfo}
              title="Важно знать"
              variant="aqua"
            />
            <InvitationGroupChatBlock
              className={styles.sharedBlock}
              show={invite.showGroupChat}
              text={invite.groupChatText}
              url={invite.groupChatUrl}
              variant="aqua"
            />
          </section>
        ) : null}

        {invite.showRsvp ? (
          <section className={styles.rsvp} data-reveal data-invite-section="rsvp" id="rsvp">
            <h2>
              Форма
              <br />
              для заполнения
            </h2>
            <p>{invite.rsvpText}</p>
            <time dateTime={invite.rsvpDate}>Ответьте до {formatDate(invite.rsvpDate)}</time>
            <div className={styles.rsvpPanel}>
              <InvitationRsvpForm
                className={styles.rsvpForm}
                questions={invite.rsvpQuestions}
                rsvpDate={invite.rsvpDate}
                siteId={siteId}
                variant="aqua"
              />
            </div>
          </section>
        ) : null}

        <section className={styles.closing} data-reveal data-invite-section="portrait">
          <Thread className={styles.closingThread} />
          <p className={styles.closingNote}>Мы будем с нетерпением ждать вас!</p>
          <figure className={styles.closingPhoto}>
            <Photo alt={`${invite.groom} и ${invite.bride}`} src={portraitImage} />
          </figure>
          <h2>
            {invite.groom} <i>&</i> {invite.bride}
          </h2>
          <time dateTime={invite.date}>{formatDate(invite.date)}</time>
          <a href="#thread-top">
            <ArrowUp aria-hidden size={14} /> Наверх
          </a>
        </section>
      </article>
    </>
  );
}
