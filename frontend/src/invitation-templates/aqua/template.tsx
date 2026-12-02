"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import {
  CalendarDays,
  ChevronDown,
  Clock3,
  Heart,
  MapPin,
  Waves,
} from "lucide-react";
import Image from "next/image";
import type { InviteState } from "@/lib/invite-state";
import type { InviteVars } from "@/lib/invite-theme";
import { mixHexColors } from "@/lib/invite-theme";
import { getYandexMapsUrl } from "@/lib/invite-map";
import {
  GuestGreeting,
  InvitationAdditionalInfoBlock,
  InvitationDressCodeBlock,
  InvitationGroupChatBlock,
  InvitationGuestSeat,
  InvitationMusicPlayer,
  InvitationRsvpForm,
} from "@/invitation-templates/components";
import WaterBackground from "./water-background";
import {
  copyReveal,
  formatDate,
  formatMonth,
  photoReveal,
  revealViewport,
  sectionReveal,
  staggerContainer,
  staggerItem,
} from "./motion";
import styles from "./template.module.css";

type CalendarDay = {
  day: number;
  label: string;
  selected: boolean;
};

type AquaTemplateProps = {
  invite: InviteState;
  inviteVars: InviteVars;
  calendarDays: CalendarDay[];
  coverImage: string;
  portraitImage: string;
  siteId?: string;
  venueImage: string;
};

function isRuntimeImageSource(src: string) {
  return src.startsWith("data:") || src.startsWith("/api/");
}

function isLongHeroName(groom: string, bride: string) {
  return groom.length > 12 || bride.length > 12 || groom.length + bride.length > 22;
}

function GlassSection({
  children,
  className,
  id,
  light,
  section,
}: Readonly<{
  children: ReactNode;
  className?: string;
  id?: string;
  light?: boolean;
  section: string;
}>) {
  return (
    <motion.section
      className={`${styles.glass} ${light ? styles.glassLight : ""} ${className ?? ""}`}
      data-invite-section={section}
      id={id}
      initial="hidden"
      variants={sectionReveal}
      viewport={revealViewport}
      whileInView="visible"
    >
      {children}
    </motion.section>
  );
}

export default function AquaTemplate({
  invite,
  inviteVars,
  calendarDays,
  coverImage,
  portraitImage,
  siteId,
  venueImage,
}: AquaTemplateProps) {
  const accent = inviteVars["--invite-accent"];
  const ink = inviteVars["--invite-ink"];
  const foam = inviteVars["--invite-photo-text"];

  const deep = mixHexColors(accent, ink, 0.68);
  const shallow = mixHexColors(accent, foam, 0.16);
  const longHeroNames = isLongHeroName(invite.groom, invite.bride);
  const mapUrl = getYandexMapsUrl(invite.mapUrl);

  return (
    <>
      <InvitationMusicPlayer
        enabled={invite.musicEnabled}
        title={invite.musicTitle}
        url={invite.musicUrl}
      />
      <article className={styles.shell} style={inviteVars}>
        <WaterBackground
          className={styles.water}
          deep={deep}
          foam={foam}
          shallow={shallow}
        />

        <div className={styles.content}>
          <motion.section
            className={styles.hero}
            data-invite-section="hero"
            initial="hidden"
            variants={sectionReveal}
            viewport={revealViewport}
            whileInView="visible"
          >
            <motion.div className={styles.heroCover} variants={photoReveal}>
              <Image
                alt=""
                className={styles.heroCoverImage}
                fill
                priority
                sizes="(max-width: 640px) 100vw, 640px"
                src={coverImage}
                unoptimized={isRuntimeImageSource(coverImage)}
              />
            </motion.div>

            <motion.div className={styles.heroTop} variants={copyReveal}>
              <p className={styles.heroKicker}>
                <Waves aria-hidden size={14} />
                Приглашение на свадьбу
              </p>
              <h1
                className={`${styles.heroNames} ${longHeroNames ? styles.heroNamesCompact : ""}`}
              >
                <span className={styles.heroName}>{invite.groom}</span>
                <span aria-hidden className={styles.heroAmp}>
                  &
                </span>
                <span className={styles.heroName}>{invite.bride}</span>
              </h1>
            </motion.div>

            <motion.div className={styles.heroFooter} variants={copyReveal}>
              <p className={styles.heroDate}>
                {invite.date.slice(8, 10)}
                <span>—</span>
                {invite.date.slice(5, 7)}
              </p>
              <div className={styles.heroColumns}>
                <div className={styles.heroColumn}>
                  <span className={styles.heroColumnLabel}>Когда</span>
                  <p>
                    {formatDate(invite.date)}
                    <br />
                    Начало в {invite.time}
                  </p>
                </div>
                <div className={styles.heroColumn}>
                  <span className={styles.heroColumnLabel}>Где</span>
                  <p>
                    {invite.venue}
                    <br />
                    {invite.city}
                  </p>
                </div>
              </div>
            </motion.div>

            <a
              aria-label="К приглашению"
              className={styles.heroScroll}
              href="#aqua-greeting"
            >
              <ChevronDown aria-hidden size={18} />
            </a>
          </motion.section>

          <GlassSection className={styles.greetingSection} id="aqua-greeting" light section="greeting">
            <span className={styles.sectionNumber}>01</span>
            <Heart aria-hidden className={styles.sectionIcon} size={22} />
            <h2 className={styles.heading}>
              <GuestGreeting suffix="!">Дорогие гости!</GuestGreeting>
            </h2>
            <p className={styles.lead}>{invite.lead}</p>
          </GlassSection>

          <GlassSection className={styles.whenSection} section="date">
            <span className={styles.sectionNumber}>02</span>
            <CalendarDays aria-hidden className={styles.sectionIcon} size={22} />
            <h2 className={styles.heading}>Когда?</h2>
            <p className={styles.month}>{formatMonth(invite.date)}</p>
            <motion.div
              className={styles.calendar}
              initial="hidden"
              variants={staggerContainer}
              viewport={revealViewport}
              whileInView="visible"
            >
              {calendarDays.map((item) => (
                <motion.div
                  className={item.selected ? styles.calendarSelected : undefined}
                  key={`${item.label}-${item.day}`}
                  variants={staggerItem}
                >
                  <span>{item.label}</span>
                  <strong>{item.day}</strong>
                </motion.div>
              ))}
            </motion.div>
            <p className={styles.metaRow}>
              <span>{formatDate(invite.date)}</span>
              <span>
                <Clock3 aria-hidden size={14} />
                {invite.time}
              </span>
            </p>
          </GlassSection>

          <GlassSection className={styles.locationSection} section="location">
            <motion.figure className={styles.venuePhoto} variants={photoReveal}>
              <span className={`${styles.sectionNumber} ${styles.sectionNumberOnPhoto}`}>03</span>
              <Image
                alt=""
                className={styles.photoImage}
                fill
                sizes="(max-width: 640px) 100vw, 560px"
                src={venueImage}
                unoptimized={isRuntimeImageSource(venueImage)}
              />
            </motion.figure>
            <MapPin aria-hidden className={styles.sectionIcon} size={22} />
            <h2 className={styles.heading}>Где?</h2>
            <p className={styles.venueName}>{invite.venue}</p>
            <p className={styles.venueAddress}>
              {invite.address}
              {invite.address && invite.city ? ", " : ""}
              {invite.city}
            </p>
            {mapUrl ? (
              <a className={styles.mapButton} href={mapUrl} rel="noreferrer" target="_blank">
                Посмотреть на карте
              </a>
            ) : null}
          </GlassSection>
          <InvitationGuestSeat />

          {invite.showSchedule ? (
            <GlassSection className={styles.programSection} section="schedule">
              <span className={styles.sectionNumber}>04</span>
              <h2 className={styles.heading}>Программа</h2>
              <motion.ul
                className={styles.timeline}
                initial="hidden"
                variants={staggerContainer}
                viewport={revealViewport}
                whileInView="visible"
              >
                {invite.schedule.map((item, index) => (
                  <motion.li
                    className={styles.timelineItem}
                    key={`${item.time}-${index}`}
                    variants={staggerItem}
                  >
                    <time>{item.time}</time>
                    <span aria-hidden className={styles.timelineDot} />
                    <div>
                      <strong>{item.title}</strong>
                      {item.description ? <p>{item.description}</p> : null}
                    </div>
                  </motion.li>
                ))}
              </motion.ul>
            </GlassSection>
          ) : null}

          {invite.showDressCode ? (
            <GlassSection className={styles.dressSection} section="dress-code">
              <span className={styles.sectionNumber}>05</span>
              <InvitationDressCodeBlock
                colors={invite.dressCodeColors}
                text={invite.dressCode}
                variant="aqua"
              />
            </GlassSection>
          ) : null}

          {invite.showGroupChat ? (
            <GlassSection className={styles.groupChatSection} section="chat">
              <span className={styles.sectionNumber}>06</span>
              <InvitationGroupChatBlock
                show={invite.showGroupChat}
                text={invite.groupChatText}
                url={invite.groupChatUrl}
                variant="aqua"
              />
            </GlassSection>
          ) : null}

          {invite.showAdditionalInfo ? (
            <GlassSection className={styles.additionalInfoSection} section="info">
              <span className={styles.sectionNumber}>07</span>
              <InvitationAdditionalInfoBlock
                show={invite.showAdditionalInfo}
                text={invite.additionalInfo}
                variant="aqua"
              />
            </GlassSection>
          ) : null}

          {invite.showRsvp ? (
            <GlassSection className={styles.rsvpSection} id="rsvp" section="rsvp">
              <span className={styles.sectionNumber}>08</span>
              <div className={styles.rsvpHeader}>
                <span className={styles.rsvpEyebrow}>RSVP</span>
                <h2 className={styles.heading}>Анкета гостя</h2>
                <p className={styles.rsvpCopy}>{invite.rsvpText}</p>
                <span className={styles.rsvpDeadline}>
                  Ждем ваш ответ до {formatDate(invite.rsvpDate)}
                </span>
              </div>
              <InvitationRsvpForm
                questions={invite.rsvpQuestions}
                rsvpDate={invite.rsvpDate}
                siteId={siteId}
                variant="aqua"
              />
            </GlassSection>
          ) : null}

          <motion.section
            className={styles.closing}
            data-invite-section="portrait"
            initial="hidden"
            variants={sectionReveal}
            viewport={revealViewport}
            whileInView="visible"
          >
            <motion.figure className={styles.portrait} variants={photoReveal}>
              <Image
                alt=""
                className={styles.photoImage}
                fill
                sizes="(max-width: 640px) 100vw, 560px"
                src={portraitImage}
                unoptimized={isRuntimeImageSource(portraitImage)}
              />
            </motion.figure>
            <motion.div className={styles.closingCard} variants={copyReveal}>
              <p className={styles.closingLabel}>До встречи у воды</p>
              <h2 className={styles.closingTitle}>Ждём всех!</h2>
              <p className={styles.closingNames}>
                {invite.groom} & {invite.bride}
              </p>
              {invite.showRsvp ? (
                <a className={styles.closingLink} href="#rsvp">
                  Подтвердить присутствие
                </a>
              ) : null}
            </motion.div>
          </motion.section>
        </div>
      </article>
    </>
  );
}
