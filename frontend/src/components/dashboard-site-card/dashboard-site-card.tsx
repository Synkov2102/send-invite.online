"use client";

import {
  Armchair,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Globe2,
  MessageSquareText,
  PanelsTopLeft,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ResponsesModal from "@/components/responses-modal";
import { fetchInviteResponses } from "@/lib/api/sites";
import type { InviteResponseData, OwnedInviteSite } from "@/lib/backend-api";
import { getInviteTemplateName } from "@/lib/invite-templates";
import styles from "./dashboard-site-card.module.css";

type DashboardSiteCardProps = {
  site: OwnedInviteSite;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export default function DashboardSiteCard({ site }: DashboardSiteCardProps) {
  const [details, setDetails] = useState<InviteResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const router = useRouter();

  async function deleteDraft() {
    if (
      !window.confirm(
        `Удалить черновик «${site.groom} & ${site.bride}» вместе со списком гостей и рассадкой? Вернуть его будет нельзя.`,
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/sites/${encodeURIComponent(site.id)}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => ({}))) as { error?: string };

        throw new Error(result.error ?? "Не удалось удалить черновик.");
      }

      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Не удалось удалить черновик.");
      setIsDeleting(false);
    }
  }

  // site.responseCount — снэпшот с загрузки страницы; после открытия модалки
  // предпочитаем свежие данные, если гость успел ответить между загрузкой и открытием.
  const responseCount = details ? details.responses.length : site.responseCount;

  async function openResponses() {
    if (details) {
      setIsOpen(true);
      return;
    }

    setIsLoading(true);
    setLoadError(false);

    try {
      setDetails((await fetchInviteResponses(site.id)) as InviteResponseData);
      setIsOpen(true);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }

  const status = site.accessExpired
    ? { label: "Срок доступа истёк", tone: styles.isHidden }
    : !site.isPaid
      ? site.isPaymentPending
        ? { label: "Ожидает оплаты", tone: styles.isPending }
        : { label: "Черновик · не опубликован", tone: styles.isPending }
      : site.isPublished
        ? { label: "Опубликован", tone: styles.isLive }
        : { label: "Скрыт", tone: styles.isHidden };

  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <span className={styles.icon}>
          <Globe2 aria-hidden size={19} />
        </span>

        <div className={styles.title}>
          <h2>
            {site.groom} &amp; {site.bride}
          </h2>
          <p>
            {getInviteTemplateName(site.templateId)}
            {site.date ? ` · ${formatDate(site.date)}` : null}
          </p>
        </div>

        <span className={`${styles.status} ${status.tone}`}>
          <i />
          {status.label}
        </span>
      </header>

      <div className={styles.responses}>
        <span className={styles.responsesLabel}>
          <MessageSquareText aria-hidden size={16} />
          {!site.rsvpEnabled
            ? "Сбор ответов отключён"
            : responseCount === 0
              ? "Ответов пока нет"
              : "Ответов гостей"}
          {site.rsvpEnabled && responseCount > 0 ? <b>{responseCount}</b> : null}
        </span>

        {!site.rsvpEnabled || (site.accessExpired && responseCount === 0) ? null : responseCount ===
          0 ? (
          <Link
            className={styles.quiet}
            // A draft or a hidden site has no public page: its form is seen in the editor preview.
            href={site.isPublished ? site.url : `/editor?site=${site.id}&step=guests&preview=1`}
            target="_blank"
          >
            Проверить форму
          </Link>
        ) : (
          <button
            className={styles.review}
            disabled={isLoading}
            onClick={() => void openResponses()}
            type="button"
          >
            {isLoading ? "Загружаем…" : "Посмотреть ответы"}
          </button>
        )}
      </div>

      {loadError ? (
        <p className={styles.error} role="alert">
          Не удалось загрузить ответы. Попробуйте ещё раз.
        </p>
      ) : null}

      <footer className={styles.actions}>
        {site.accessExpired ? (
          <p className={styles.expiredMessage}>
            Изменить дату события и отредактировать приглашение нельзя.
          </p>
        ) : (
          <>
            <Link className={styles.primary} href={`/editor?site=${site.id}`}>
              <Pencil aria-hidden size={15} />
              Редактировать
            </Link>

            <Link href={`/dashboard/sites/${site.id}/guests`}>
              <Users aria-hidden size={15} />
              Гости
            </Link>

            <Link href={`/dashboard/sites/${site.id}/seating`}>
              <Armchair aria-hidden size={15} />
              Рассадка
            </Link>

            {site.isPaid ? (
              <>
                {site.isPublished ? (
                  <a href={site.url} rel="noreferrer" target="_blank">
                    <ExternalLink aria-hidden size={15} />
                    Открыть сайт
                  </a>
                ) : null}

                <form action={`/dashboard/actions/sites/${site.id}/visibility`} method="post">
                  <input
                    name="isPublished"
                    type="hidden"
                    value={site.isPublished ? "false" : "true"}
                  />
                  <button type="submit">
                    {site.isPublished ? (
                      <>
                        <EyeOff aria-hidden size={15} />
                        Скрыть
                      </>
                    ) : (
                      <>
                        <Eye aria-hidden size={15} />
                        Опубликовать
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <Link className={styles.pay} href={`/editor?site=${site.id}`}>
                <CreditCard aria-hidden size={15} />
                Оплатить и опубликовать
              </Link>
            )}

            <Link href={`/templates?site=${site.id}`}>
              <PanelsTopLeft aria-hidden size={15} />
              Сменить шаблон
            </Link>

            {/* An unpaid draft can go: abandoned ones would pile up in the list. */}
            {!site.isPaid && !site.isPaymentPending ? (
              <button
                className={styles.danger}
                disabled={isDeleting}
                onClick={() => void deleteDraft()}
                type="button"
              >
                <Trash2 aria-hidden size={15} />
                {isDeleting ? "Удаляем…" : "Удалить черновик"}
              </button>
            ) : null}
          </>
        )}
      </footer>
      {deleteError ? (
        <p className={styles.error} role="alert">
          {deleteError}
        </p>
      ) : null}

      {isOpen && details ? (
        <ResponsesModal
          data={details}
          downloadUrl={`/downloads/sites/${site.id}/responses`}
          onClose={() => setIsOpen(false)}
          title={`${site.groom} & ${site.bride}`}
        />
      ) : null}
    </section>
  );
}
