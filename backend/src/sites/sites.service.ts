import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import ExcelJS from "exceljs";
import {
  isInviteAccessExpired,
  isIsoDate,
  isSiteAccessExpired,
  parseCreateInviteSitePayload,
  type CreateInviteSitePayload,
  type PublishedInviteSite,
} from "@invite/shared";
import { InviteSiteStore } from "./invite-site.store";
import { InviteResponseStore } from "./invite-response.store";
import { InviteTemplateStore } from "./invite-template.store";
import { InviteGuestStore } from "../guests/invite-guest.store";
import { InviteSeatingStore } from "../guests/invite-seating.store";
import { PaymentOrderStore } from "../payments/payment-order.store";
import { parseDataMusicUrl, parseDataUrl } from "./media-utils";
import { parseRsvpResponse } from "./rsvp-response.parser";
import {
  getImageFieldForSlot,
  INVITE_IMAGE_SLOTS,
  isInviteImageSlot,
} from "./site-image-slots";
import {
  ALLOWED_AUDIO_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  convertImageToWebp,
  getCreateSiteErrorMessage,
  getPublicImageUrl,
  getPublicMusicUrl,
  InviteImageUploadError,
  InviteMusicUploadError,
  isS3NotConfiguredError,
  resolveStoredMedia,
  stripMediaVersion,
  WEBP_MIME_TYPE,
  type ServedMedia,
} from "./sites-media";
import { assertAllowedStoredMediaUrl, assertMediaFileSize } from "./media-url";
import { sanitizeExcelCell } from "./excel-sanitize";
import { isS3ObjectRef, S3StorageService } from "../storage/s3-storage.service";

const DEFAULT_MAX_RESPONSES_PER_SITE = 500;

/** Hard cap on RSVP rows per site — bounds the damage of a public-form flood. */
function getMaxResponsesPerSite() {
  const configured = Number(process.env.MAX_RSVP_RESPONSES_PER_SITE);

  return Number.isInteger(configured) && configured > 0
    ? configured
    : DEFAULT_MAX_RESPONSES_PER_SITE;
}

@Injectable()
export class SitesService {
  private readonly logger = new Logger(SitesService.name);

  constructor(
    private readonly inviteResponses: InviteResponseStore,
    private readonly inviteSites: InviteSiteStore,
    private readonly inviteTemplates: InviteTemplateStore,
    private readonly s3Storage: S3StorageService,
    private readonly paymentOrders: PaymentOrderStore,
    private readonly inviteGuests: InviteGuestStore,
    private readonly inviteSeating: InviteSeatingStore,
  ) {}

  /**
   * Removes an unpaid draft with its guests, seating, answers and uploaded media.
   * A paid site, or one with a payment on its way, is never removed.
   */
  async deleteDraft(ownerId: string, siteId: string) {
    const site = await this.getOwnedSite(ownerId, siteId);

    if (site.isPaid) {
      throw new BadRequestException({ error: "Оплаченный сайт удалить нельзя." });
    }

    if ((await this.paymentOrders.listSitesWithPendingOrders([siteId])).has(siteId)) {
      throw new BadRequestException({
        error: "Оплата этого приглашения ещё идёт. Подождите несколько минут.",
      });
    }

    if (!(await this.inviteSites.deleteUnpaidSite(siteId, ownerId))) {
      throw new ConflictException({ error: "Сайт уже изменился. Обновите страницу." });
    }

    await Promise.all([
      this.inviteGuests.deleteGuestsBySite(siteId),
      this.inviteSeating.deleteSeating(siteId),
      this.inviteResponses.deleteResponsesBySite(siteId),
    ]);
    await this.deleteUnusedMedia(site.invite, {
      ...site.invite,
      coverImageUrl: "",
      musicUrl: "",
      portraitImageUrl: "",
      venueImageUrl: "",
    });

    return { id: siteId };
  }

  async createSite(body: unknown, ownerId: string) {
    const site = await this.createDraftForCheckout(body, ownerId);

    return {
      id: site.id,
      url: `/invite/sites/${site.id}`,
    };
  }

  async createDraftForCheckout(body: unknown, ownerId: string) {
    const parsed = parseCreateInviteSitePayload(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    try {
      await this.assertKnownTemplate(parsed.payload.templateId);
      const payload = await this.prepareSitePayload(parsed.payload);

      return await this.inviteSites.saveInviteSite(payload, ownerId);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException({
        error: getCreateSiteErrorMessage(error),
      });
    }
  }

  async getPublishedSiteForClient(id: string) {
    const site = await this.inviteSites.getInviteSite(id);

    if (!site || !site.isPublished || isInviteAccessExpired(site.invite.date)) {
      return null;
    }

    return this.toPublishedSiteForClient(site);
  }

  async getManagedSite(ownerId: string, siteId: string) {
    const site = await this.getOwnedSite(ownerId, siteId);
    const publicSite = this.toPublishedSiteForClient(site);

    return {
      ...publicSite,
      accessExpired: isSiteAccessExpired(site),
      isPaid: site.isPaid,
      isPublished: site.isPublished,
    };
  }

  async updateDraftForCheckout(ownerId: string, siteId: string, body: unknown) {
    const existingSite = await this.getOwnedSite(ownerId, siteId);

    if (existingSite.isPaid) {
      throw new BadRequestException({
        // The code lets the editor tell a draft paid in another tab from other errors.
        code: "already_paid",
        error: "Этот сайт уже оплачен.",
      });
    }

    await this.updateSite(ownerId, siteId, body);
    return this.getOwnedSite(ownerId, siteId);
  }

  async siteExists(siteId: string) {
    return Boolean(await this.inviteSites.getInviteSite(siteId));
  }

  async publishAfterPayment(siteId: string) {
    const justPublished = await this.inviteSites.markInviteSitePaidAndPublished(siteId);

    if (!justPublished && !(await this.siteExists(siteId))) {
      throw new NotFoundException({ error: "Сайт не найден." });
    }

    return justPublished;
  }

  async updateSite(ownerId: string, siteId: string, body: unknown) {
    const existingSite = await this.getOwnedSite(ownerId, siteId);
    const parsed = parseCreateInviteSitePayload(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    if (isSiteAccessExpired(existingSite)) {
      throw new BadRequestException({
        error: "Срок доступа истёк. Изменение приглашения и даты события недоступно.",
      });
    }

    await this.assertKnownTemplate(parsed.payload.templateId);

    const payloadWithExistingMedia = this.restoreExistingMediaRefs(
      siteId,
      parsed.payload,
      existingSite,
    );
    const payload = await this.prepareSitePayload(payloadWithExistingMedia, existingSite.invite);
    let site: PublishedInviteSite | null;

    try {
      site = await this.inviteSites.updateInviteSite(
        siteId,
        ownerId,
        payload,
        existingSite.updatedAt,
      );
    } catch (error) {
      await this.deleteUnusedMedia(payload.invite, existingSite.invite);
      throw error;
    }

    if (!site) {
      await this.deleteUnusedMedia(payload.invite, existingSite.invite);
      throw new ConflictException({
        error: "Сайт изменили параллельно. Обновите страницу и сохраните ещё раз.",
      });
    }

    await this.deleteUnusedMedia(existingSite.invite, payload.invite);

    return {
      id: site.id,
      url: `/invite/sites/${site.id}`,
    };
  }

  async setSitePublished(ownerId: string, siteId: string, body: unknown) {
    const isPublished = this.parsePublishedFlag(body);
    const existingSite = await this.getOwnedSite(ownerId, siteId);

    if (isPublished && !existingSite.isPaid) {
      throw new ForbiddenException({
        error: "Оплатите сайт перед публикацией.",
      });
    }

    if (isPublished && isInviteAccessExpired(existingSite.invite.date)) {
      throw new BadRequestException({
        error: "Срок доступа истёк. Повторная публикация недоступна.",
      });
    }

    const site = await this.inviteSites.setInviteSitePublished(
      siteId,
      ownerId,
      isPublished,
    );

    if (!site) {
      throw new NotFoundException({ error: "Сайт не найден." });
    }

    return {
      id: site.id,
      isPublished: site.isPublished,
    };
  }

  async saveResponse(siteId: string, body: unknown) {
    const site = await this.inviteSites.getInviteSite(siteId);

    if (!site || !site.isPublished || isInviteAccessExpired(site.invite.date)) {
      throw new NotFoundException({ error: "Сайт не найден." });
    }

    if (!site.invite.showRsvp) {
      throw new BadRequestException({ error: "Форма ответов отключена." });
    }

    const response = parseRsvpResponse(body, site.invite.rsvpQuestions);
    const saved = await this.inviteResponses.upsertResponse({
      ...response,
      maxResponses: getMaxResponsesPerSite(),
      siteId,
    });

    if (!saved) {
      throw new BadRequestException({
        error: "Достигнут лимит ответов для этого приглашения.",
      });
    }

    return {
      id: saved.id,
      updatedAt: saved.updatedAt,
    };
  }

  async getOwnedSites(ownerId: string) {
    const sites = await this.inviteSites.listInviteSitesByOwner(ownerId);
    const [counts, pendingPayments] = await Promise.all([
      this.inviteResponses.countResponsesBySites(sites.map((site) => site.id)),
      this.paymentOrders.listSitesWithPendingOrders(
        sites.filter((site) => !site.isPaid).map((site) => site.id),
      ),
    ]);

    return {
      sites: sites.map((site) => ({
        accessExpired: isSiteAccessExpired(site),
        isPaymentPending: pendingPayments.has(site.id),
        bride: site.invite.bride,
        createdAt: site.createdAt,
        date: site.invite.date,
        groom: site.invite.groom,
        id: site.id,
        isPaid: site.isPaid,
        isPublished: site.isPublished,
        rsvpEnabled: site.invite.showRsvp,
        responseCount: counts.get(site.id) ?? 0,
        templateId: site.templateId,
        url: `/invite/sites/${site.id}`,
      })),
    };
  }

  async getResponses(ownerId: string, siteId: string) {
    const [site, responses] = await Promise.all([
      this.getOwnedSite(ownerId, siteId),
      this.inviteResponses.listResponsesBySite(siteId),
    ]);

    return {
      questions: site.invite.rsvpQuestions.map((question) => question.title),
      responses: responses.map((response) => ({
        answers: response.answers,
        ...(response.attendance ? { attendance: response.attendance } : {}),
        createdAt: response.createdAt,
        guestName: response.guestName,
        id: response.id,
        updatedAt: response.updatedAt,
      })),
      site: {
        bride: site.invite.bride,
        date: site.invite.date,
        groom: site.invite.groom,
        id: site.id,
      },
    };
  }

  async exportResponses(ownerId: string, siteId: string) {
    const data = await this.getResponses(ownerId, siteId);
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Ответы гостей", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    const hasAttendance = data.responses.some((response) => response.attendance);

    worksheet.columns = [
      { header: "Дата ответа", key: "updatedAt", width: 22 },
      { header: "Имя гостя", key: "guestName", width: 30 },
      // Families on personal links: who of them comes.
      ...(hasAttendance ? [{ header: "Кто придёт", key: "attendance", width: 30 }] : []),
      ...data.questions.map((question, index) => ({
        header: question,
        key: `question-${index}`,
        width: 32,
      })),
    ];

    for (const response of data.responses) {
      const row: Record<string, Date | string> = {
        guestName: sanitizeExcelCell(response.guestName),
        updatedAt: new Date(response.updatedAt),
        ...(response.attendance ? { attendance: sanitizeExcelCell(response.attendance) } : {}),
      };

      for (const answer of response.answers) {
        row[`question-${answer.questionIndex}`] = sanitizeExcelCell(answer.values.join(", "));
      }

      worksheet.addRow(row);
    }

    worksheet.autoFilter = {
      from: { column: 1, row: 1 },
      to: { column: worksheet.columnCount, row: 1 },
    };
    worksheet.getRow(1).height = 28;
    worksheet.getRow(1).eachCell((cell) => {
      cell.alignment = { vertical: "middle", wrapText: true };
      cell.fill = {
        fgColor: { argb: "FF26383A" },
        pattern: "solid",
        type: "pattern",
      };
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    });
    worksheet.getColumn("updatedAt").numFmt = "yyyy-mm-dd hh:mm";
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        row.alignment = { vertical: "top", wrapText: true };
      }
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const couple = [data.site.groom, data.site.bride].filter(Boolean).join("-");
    const safeName = couple.replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]+/g, "-").replace(/^-|-$/g, "");

    return {
      buffer: Buffer.from(buffer),
      filename: `rsvp-${safeName || siteId}.xlsx`,
    };
  }

  async getMusic(id: string, requesterId: string | null = null): Promise<ServedMedia> {
    const site = await this.inviteSites.getInviteSite(id);

    if (!site?.invite.musicEnabled || !site.invite.musicUrl) {
      throw new NotFoundException("Music file not found");
    }

    this.assertMediaAccess(site, requesterId);

    return resolveStoredMedia(site.invite.musicUrl, this.s3Storage, "Music file not found");
  }

  async getImage(
    id: string,
    slot: string,
    requesterId: string | null = null,
  ): Promise<ServedMedia> {
    if (!isInviteImageSlot(slot)) {
      throw new NotFoundException("Image file not found");
    }

    const site = await this.inviteSites.getInviteSite(id);

    if (!site) {
      throw new NotFoundException("Image file not found");
    }

    this.assertMediaAccess(site, requesterId);

    const imageUrl = site.invite[getImageFieldForSlot(slot)];

    if (!imageUrl) {
      throw new NotFoundException("Image file not found");
    }

    return resolveStoredMedia(imageUrl, this.s3Storage, "Image file not found");
  }

  private assertMediaAccess(
    site: { invite: { date: string }; isPublished: boolean; ownerId: string | null },
    requesterId: string | null,
  ) {
    if (site.isPublished && !isInviteAccessExpired(site.invite.date)) {
      return;
    }

    if (requesterId && site.ownerId === requesterId) {
      return;
    }

    throw new NotFoundException("Media file not found");
  }

  private async prepareSitePayload(
    payload: CreateInviteSitePayload,
    existingInvite?: PublishedInviteSite["invite"],
  ) {
    if (!isIsoDate(payload.invite.date)) {
      throw new BadRequestException({ error: "Укажите корректную дату события." });
    }

    if (isInviteAccessExpired(payload.invite.date)) {
      throw new BadRequestException({
        error: "Срок доступа для этой даты уже истёк.",
      });
    }

    this.assertStoredMediaUrls(payload, existingInvite);
    const payloadWithImages = await this.uploadInviteImagesIfNeeded(payload);

    return this.uploadInviteMusicIfNeeded(payloadWithImages);
  }

  private async assertKnownTemplate(templateId: string) {
    const template = await this.inviteTemplates.findInviteTemplate(templateId);

    if (!template) {
      throw new BadRequestException({ error: "Неизвестный шаблон приглашения." });
    }

    return template;
  }

  private parsePublishedFlag(body: unknown) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new BadRequestException({ error: "Некорректный статус сайта." });
    }

    const isPublished = (body as Record<string, unknown>).isPublished;

    if (typeof isPublished !== "boolean") {
      throw new BadRequestException({ error: "Некорректный статус сайта." });
    }

    return isPublished;
  }

  private async uploadInviteMusicIfNeeded(
    payload: CreateInviteSitePayload,
  ): Promise<CreateInviteSitePayload> {
    if (!payload.invite.musicEnabled || !payload.invite.musicUrl.startsWith("data:")) {
      return payload;
    }

    const parsedMusic = parseDataMusicUrl(payload.invite.musicUrl);

    if (!parsedMusic) {
      throw new InviteMusicUploadError();
    }

    if (!ALLOWED_AUDIO_MIME_TYPES.has(parsedMusic.mime.toLowerCase())) {
      throw new InviteMusicUploadError();
    }

    assertMediaFileSize(parsedMusic.buffer, "музыки");

    try {
      const musicUrl = await this.s3Storage.uploadInviteMusicObject({
        buffer: parsedMusic.buffer,
        contentType: parsedMusic.mime,
      });

      return {
        ...payload,
        invite: {
          ...payload.invite,
          musicUrl,
        },
      };
    } catch (error) {
      if (isS3NotConfiguredError(error)) {
        throw error;
      }

      throw new InviteMusicUploadError();
    }
  }

  private restoreExistingMediaRefs(
    siteId: string,
    payload: CreateInviteSitePayload,
    existingSite: PublishedInviteSite,
  ): CreateInviteSitePayload {
    const invite = { ...payload.invite };

    for (const { field, slot } of INVITE_IMAGE_SLOTS) {
      if (stripMediaVersion(invite[field]) === `/api/sites/${siteId}/images/${slot}`) {
        invite[field] = existingSite.invite[field];
      }
    }

    if (stripMediaVersion(invite.musicUrl) === `/api/sites/${siteId}/music`) {
      invite.musicUrl = existingSite.invite.musicUrl;
    }

    return {
      ...payload,
      invite,
    };
  }

  // Удаляет S3-файлы из `staleInvite`, которых нет в `currentInvite`.
  // После успешной записи — заменённые файлы сайта (только после записи в Mongo:
  // если апдейт упадёт, сайт останется на рабочих старых файлах). После неудачной —
  // только что загруженные. S3-ref уникален для сайта (чужие ref при сохранении
  // отклоняются), так что удалённый файл больше никем не используется.
  private async deleteUnusedMedia(
    staleInvite: CreateInviteSitePayload["invite"],
    currentInvite: CreateInviteSitePayload["invite"],
  ) {
    const staleRefs = [
      ...INVITE_IMAGE_SLOTS.map(({ field }) => staleInvite[field]),
      staleInvite.musicUrl,
    ];
    const currentRefs = new Set([
      ...INVITE_IMAGE_SLOTS.map(({ field }) => currentInvite[field]),
      currentInvite.musicUrl,
    ]);
    const unusedRefs = new Set(
      staleRefs.filter((ref) => isS3ObjectRef(ref) && !currentRefs.has(ref)),
    );

    for (const ref of unusedRefs) {
      try {
        await this.s3Storage.deleteInviteMediaObject(ref);
      } catch (error) {
        // Результат запроса уже определён — осиротевший файл не повод менять ответ.
        this.logger.warn(
          `Не удалось удалить ${ref}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  async getOwnedSite(ownerId: string, siteId: string) {
    const site = await this.inviteSites.getInviteSite(siteId);

    if (!site) {
      throw new NotFoundException({ error: "Сайт не найден." });
    }

    if (site.ownerId !== ownerId) {
      throw new ForbiddenException({ error: "Нет доступа к этому сайту." });
    }

    return site;
  }

  private async uploadInviteImagesIfNeeded(
    payload: CreateInviteSitePayload,
  ): Promise<CreateInviteSitePayload> {
    let invite = payload.invite;

    for (const { field, slot } of INVITE_IMAGE_SLOTS) {
      const imageUrl = invite[field];

      if (!imageUrl.startsWith("data:")) {
        continue;
      }

      const parsedImage = parseDataUrl(imageUrl);

      if (!parsedImage || !ALLOWED_IMAGE_MIME_TYPES.has(parsedImage.mime.toLowerCase())) {
        throw new InviteImageUploadError();
      }

      assertMediaFileSize(parsedImage.buffer, "изображения");

      const webpBuffer = await convertImageToWebp(parsedImage.buffer);

      try {
        const uploadedUrl = await this.s3Storage.uploadInviteImageObject({
          buffer: webpBuffer,
          contentType: WEBP_MIME_TYPE,
          slot,
        });

        invite = {
          ...invite,
          [field]: uploadedUrl,
        };
      } catch (error) {
        if (isS3NotConfiguredError(error)) {
          throw error;
        }

        throw new InviteImageUploadError();
      }
    }

    return {
      ...payload,
      invite,
    };
  }

  private assertStoredMediaUrls(
    payload: CreateInviteSitePayload,
    existingInvite?: PublishedInviteSite["invite"],
  ) {
    const allowedS3Refs = new Set<string>();

    if (existingInvite) {
      for (const { field } of INVITE_IMAGE_SLOTS) {
        const value = existingInvite[field];

        if (value && isS3ObjectRef(value)) {
          allowedS3Refs.add(value);
        }
      }

      if (existingInvite.musicUrl && isS3ObjectRef(existingInvite.musicUrl)) {
        allowedS3Refs.add(existingInvite.musicUrl);
      }
    }

    for (const { field } of INVITE_IMAGE_SLOTS) {
      assertAllowedStoredMediaUrl(payload.invite[field], field, allowedS3Refs);
    }

    assertAllowedStoredMediaUrl(payload.invite.musicUrl, "musicUrl", allowedS3Refs);
  }

  private toPublishedSiteForClient(site: PublishedInviteSite): PublishedInviteSite {
    return {
      createdAt: site.createdAt,
      id: site.id,
      invite: {
        ...site.invite,
        coverImageUrl: getPublicImageUrl(site.id, site.invite.coverImageUrl ?? "", "cover"),
        musicUrl: getPublicMusicUrl(site.id, site.invite.musicUrl),
        portraitImageUrl: getPublicImageUrl(
          site.id,
          site.invite.portraitImageUrl ?? "",
          "portrait",
        ),
        venueImageUrl: getPublicImageUrl(site.id, site.invite.venueImageUrl ?? "", "venue"),
      },
      palette: site.palette,
      templateId: site.templateId,
      updatedAt: site.updatedAt,
    };
  }
}
