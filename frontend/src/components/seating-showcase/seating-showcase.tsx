import { Armchair, ListChecks, Lock, MousePointerClick } from "lucide-react";
import Image from "next/image";
import TrackedLink from "@/components/tracked-link";
import { INVITE_GUEST_LIMITS } from "@/lib/invite-guest-types";
import styles from "./seating-showcase.module.css";

const points = [
  {
    icon: Armchair,
    title: "Свой стол светится",
    text: "Гость открывает именную ссылку и видит свой стол на 3D-схеме зала — ещё дома, а не у входа.",
  },
  {
    icon: MousePointerClick,
    title: "Рассадка мышкой или пальцем",
    text: "Перетащите гостя на стол в кабинете — у гостей схема обновится сама.",
  },
  {
    icon: ListChecks,
    title: "Видно, кто не ответил",
    text: "У каждого гостя — «Отправлено» и «Ответил». Ссылки всем, кому ещё не отправили, копируются одной кнопкой.",
  },
  {
    icon: Lock,
    title: "Имена видите только вы",
    text: "У гостя на схеме — только номера других столов.",
  },
];

/**
 * The feature others don't have: the guest's own table on a 3D hall map, right
 * in the invitation. Screenshots are the real guest view from the editor preview.
 */
export default function SeatingShowcase({
  goal,
  price,
}: Readonly<{ goal: string; price: string }>) {
  return (
    <div className={styles.showcase}>
      <div className={styles.intro}>
        <p className={styles.badge}>Только в Send Invite</p>
        <h2>
          Гость видит свой стол — <em>прямо в приглашении</em>
        </h2>
        <p className={styles.lead}>
          Каждый гость получает именное приглашение: с обращением по имени и схемой зала, где
          подсвечен его стол. Никаких списков на входе и вопросов «а где мы сидим?».
        </p>
      </div>

      {/* On a phone the screenshots come right after the promise, before the details. */}
      <div className={styles.phones}>
        <figure className={`${styles.phone} ${styles.side}`}>
          <Image
            alt="Именное приглашение: «Дорогие Анна и Сергей!»"
            height={578}
            sizes="(max-width: 960px) 68vw, 230px"
            src="/images/brand/seating-greeting.webp"
            width={366}
          />
          <figcaption>Приглашение</figcaption>
        </figure>
        <figure className={`${styles.phone} ${styles.front}`}>
          <Image
            alt="Приглашение гостя: «Ваш стол — Стол 5», стол подсвечен на схеме зала"
            height={578}
            sizes="(max-width: 960px) 68vw, 280px"
            src="/images/brand/seating-my-table.webp"
            width={366}
          />
          <figcaption>Мой стол</figcaption>
        </figure>
        <figure className={`${styles.phone} ${styles.back}`}>
          <Image
            alt="Схема всего зала в приглашении: столы с номерами, сцена и танцпол"
            height={578}
            sizes="(max-width: 960px) 68vw, 230px"
            src="/images/brand/seating-whole-hall.webp"
            width={366}
          />
          <figcaption>Весь зал</figcaption>
        </figure>
      </div>

      <div className={styles.details}>
        <ul className={styles.points}>
          {points.map((point) => (
            <li key={point.title}>
              <span className={styles.pointIcon}>
                <point.icon aria-hidden size={17} />
              </span>
              <span>
                <strong>{point.title}</strong>
                {point.text}
              </span>
            </li>
          ))}
        </ul>
        <TrackedLink className={styles.cta} goal={goal} href="/templates">
          Создать со схемой зала
        </TrackedLink>
        <p className={styles.note}>
          Входит в {price} — без доплат · до {INVITE_GUEST_LIMITS.guestsPerSite} именных приглашений
        </p>
      </div>
    </div>
  );
}
