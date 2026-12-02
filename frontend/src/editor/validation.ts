import { isInviteAccessExpired, isIsoDate } from "@invite/shared";
import type { InviteState } from "@/lib/invite-state";
import { getYandexMapsUrl } from "@/lib/invite-map";
import { isHttpUrl } from "@/lib/safe-url";

export const PAST_DATE_ERROR = "Дата уже прошла — укажите дату свадьбы";

export function getEditorStepErrors(invite: InviteState) {
  const basicErrors = [
    !invite.groom.trim() ? "Укажите имя жениха" : null,
    !invite.bride.trim() ? "Укажите имя невесты" : null,
    !invite.date ? "Укажите дату события" : null,
    invite.date && !isIsoDate(invite.date) ? "Укажите корректную дату события" : null,
    // Access ends 10 days after it: a site paid for with such a date is expired at once.
    invite.date && isIsoDate(invite.date) && isInviteAccessExpired(invite.date)
      ? PAST_DATE_ERROR
      : null,
    !invite.time ? "Укажите время события" : null,
    !invite.city.trim() ? "Укажите город" : null,
    !invite.venue.trim() ? "Укажите площадку" : null,
    !invite.address.trim() ? "Укажите адрес" : null,
    invite.mapUrl?.trim() && !getYandexMapsUrl(invite.mapUrl)
      ? "Добавьте корректную ссылку на место в Яндекс Картах"
      : null,
  ].filter((error): error is string => Boolean(error));
  const scheduleErrors = [
    invite.showSchedule && invite.schedule.some((item) => !item.time || !item.title.trim())
      ? "Заполните время и название каждого события"
      : null,
    invite.showGroupChat && !invite.groupChatUrl.trim() ? "Укажите ссылку на общий чат" : null,
    invite.showGroupChat && invite.groupChatUrl.trim() && !isHttpUrl(invite.groupChatUrl.trim())
      ? "Ссылка на чат должна начинаться с http:// или https://"
      : null,
    invite.showAdditionalInfo && !invite.additionalInfo.trim()
      ? "Добавьте текст дополнительной информации"
      : null,
  ].filter((error): error is string => Boolean(error));
  const guestErrors = !invite.showRsvp
    ? []
    : [
        !invite.rsvpDate ? "Укажите срок ответа гостей" : null,
        invite.rsvpQuestions.length === 0 ? "Добавьте хотя бы один вопрос" : null,
        invite.rsvpQuestions.some(
          (question) =>
            !question.title.trim() ||
            question.options.length < 2 ||
            question.options.some((option) => !option.trim()),
        )
          ? "Заполните вопросы и добавьте минимум два варианта ответа"
          : null,
      ].filter((error): error is string => Boolean(error));

  return [basicErrors, scheduleErrors, guestErrors, [], [], []] as const;
}
