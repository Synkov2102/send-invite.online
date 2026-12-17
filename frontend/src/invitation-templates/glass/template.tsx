"use client";

import Image from "next/image";
import { MoveUpRight } from "lucide-react";
import type { CSSProperties } from "react";

import { formatDate, formatInviteDate } from "@/lib/invite-date";
import { getYandexMapsUrl } from "@/lib/invite-map";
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
} from "../components";
import type { SharedTemplateViewProps } from "../registry";
import { CrystalPortrait } from "./crystal-portrait";
import { FlutedGlass } from "./fluted-glass";
import styles from "./template.module.css";

export default function GlassTemplate({
  calendarDays,
  coverImage,
  invite,
  inviteVars,
  portraitImage,
  siteId,
  venueImage,
}: SharedTemplateViewProps) {
  const ref = useScrollReveal(invite);
  const names = [invite.groom, invite.bride].filter(Boolean).join(" и ");
  const longestWord = Math.max(...names.split(/\s+/).map((word) => word.length), 1);
  const mapUrl = getYandexMapsUrl(invite.mapUrl);
  const chatUrl = invite.showGroupChat ? getSafeHttpUrl(invite.groupChatUrl) : null;
  const hasInfo = invite.showAdditionalInfo && invite.additionalInfo.trim().length > 0;
  const shortDate = formatInviteDate(invite.date, {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).replaceAll(".", "/");

  return (
    <article className={styles.shell} ref={ref} style={inviteVars}>
      <InvitationMusicPlayer
        enabled={invite.musicEnabled}
        title={invite.musicTitle}
        url={invite.musicUrl}
      />
      <section className={styles.hero} data-invite-section="hero">
        <FlutedGlass flower="tulip" />
        <div className={styles.signature}>
          <p>Приглашение на свадьбу</p>
          <h1 style={{ "--name-length": longestWord } as CSSProperties}>
            <span>{invite.groom}</span>
            {invite.groom && invite.bride && <em> и </em>}
            <span>{invite.bride}</span>
          </h1>
          <time dateTime={invite.date || undefined}>{shortDate}</time>
        </div>
      </section>

      <div className={`${styles.light} ${styles.intro}`}>
        <figure className={styles.cover} data-invite-section="cover" data-reveal>
          <FlutedGlass alt={names} src={coverImage} />
        </figure>
        <section className={styles.content} data-invite-section="greeting">
          <h2>
            <GuestGreeting suffix="!">Дорогие гости!</GuestGreeting>
          </h2>
          <p>{invite.lead}</p>
        </section>
        <section
          className={`${styles.content} ${styles.dateContent}`}
          data-reveal
          data-invite-section="date"
        >
          <time className={styles.date} dateTime={invite.date || undefined}>
            {shortDate}
          </time>
          <p>
            {[formatInviteDate(invite.date, { weekday: "long" }), invite.time]
              .filter(Boolean)
              .join(", ")}
          </p>
          {calendarDays.length > 0 ? (
            <ol aria-label="Неделя свадьбы" className={styles.calendar}>
              {calendarDays.map((day) => (
                <li
                  aria-current={day.selected ? "date" : undefined}
                  key={`${day.label}-${day.day}`}
                >
                  <span>{day.label}</span>
                  <strong>{day.day}</strong>
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      </div>

      {invite.showSchedule ? (
        <section className={styles.dark} data-invite-section="schedule">
          <div className={styles.content}>
            <div className={styles.programTitle} data-reveal>
              <h2>
                Программа
                <br />
                вечера
              </h2>
            </div>
            <ol className={styles.schedule}>
              {invite.schedule.map((item, index) => (
                <li data-reveal key={`${item.time}-${index}`}>
                  <time>{item.time}</time>
                  <div>
                    <h3>{item.title}</h3>
                    {item.description ? <p>{item.description}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      <section className={styles.location} data-invite-section="location" data-reveal>
        <figure className={styles.venue}>
          <Image
            alt={invite.venue}
            src={venueImage}
            fill
            sizes="100vw"
            unoptimized={venueImage.startsWith("data:") || venueImage.startsWith("/api/")}
          />
        </figure>
        <div className={styles.content}>
          <h2>Место встречи</h2>
          <div className={styles.venueText}>
            <h3 className={styles.venueName}>{invite.venue}</h3>
            <address>{[invite.city, invite.address].filter(Boolean).join(", ")}</address>
          </div>
          {mapUrl ? (
            <a className={styles.link} href={mapUrl} rel="noreferrer" target="_blank">
              Открыть карту <MoveUpRight aria-hidden="true" size={14} />
            </a>
          ) : null}
        </div>
      </section>
      <InvitationGuestSeat />

      {invite.showDressCode ? (
        <section className={styles.dark} data-invite-section="dress-code">
          <div className={styles.content} data-reveal>
            <InvitationDressCodeBlock
              className={styles.shared}
              colors={invite.dressCodeColors}
              text={invite.dressCode}
            />
            <FlutedGlass flower="iris" />
          </div>
        </section>
      ) : null}

      {hasInfo || chatUrl ? (
        <div className={`${styles.dark} ${styles.notes}`}>
          {hasInfo ? (
            <section data-invite-section="info">
              <div className={styles.content} data-reveal>
                <InvitationAdditionalInfoBlock
                  className={styles.shared}
                  show={invite.showAdditionalInfo}
                  text={invite.additionalInfo}
                  title="Детали"
                />
              </div>
            </section>
          ) : null}

          {chatUrl ? (
            <section data-invite-section="chat">
              <div className={styles.content} data-reveal>
                <InvitationGroupChatBlock
                  className={styles.shared}
                  show={invite.showGroupChat}
                  text={invite.groupChatText}
                  url={chatUrl}
                />
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {invite.showRsvp ? (
        <section className={styles.light} data-invite-section="rsvp">
          <div className={styles.content} data-reveal>
            <div className={styles.reply}>
              <h2>Вы с нами?</h2>
              {invite.rsvpText ? <p>{invite.rsvpText}</p> : null}
              {invite.rsvpDate ? (
                <p className={styles.deadline}>
                  Ждём ответ до{" "}
                  <time dateTime={invite.rsvpDate}>{formatDate(invite.rsvpDate)}</time>
                </p>
              ) : null}
            </div>
            <InvitationRsvpForm
              className={styles.form}
              questions={invite.rsvpQuestions}
              rsvpDate={invite.rsvpDate}
              siteId={siteId}
            />
          </div>
        </section>
      ) : null}

      <CrystalPortrait src={portraitImage} names={names} />
    </article>
  );
}
