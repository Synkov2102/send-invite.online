import { randomBytes, randomUUID } from "crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  getGuestPersonLabel,
  INVITE_GUEST_LIMITS,
  INVITE_GUEST_TOKEN_PATTERN,
  isInviteAccessExpired,
  parseCreateInviteGuestsBody,
  parseInviteGuestInput,
  parseMarkGuestsSentBody,
  parsePersonalRsvpBody,
  parseSaveInviteSeatingBody,
  parseSeatingVisibilityBody,
  type InviteGuestInput,
  type InviteGuestPerson,
  type InviteGuestResponse,
  type InviteSeating,
  type ManagedInviteGuest,
  type PersonalInvite,
  type PersonalInviteSeat,
} from "@invite/shared";
import { InviteResponseStore, type InviteResponse } from "../sites/invite-response.store";
import { InviteSiteStore } from "../sites/invite-site.store";
import { parseRsvpAnswers } from "../sites/rsvp-response.parser";
import { SitesService } from "../sites/sites.service";
import { InviteGuestStore, type InviteGuest, type InviteGuestFields } from "./invite-guest.store";
import { InviteSeatingStore } from "./invite-seating.store";

const NOT_FOUND_ERROR = "Приглашение не найдено.";
const GUEST_NOT_FOUND_ERROR = "Гость не найден.";

export function createGuestToken() {
  return randomBytes(9).toString("base64url");
}

/**
 * Not a UUID on purpose: the public RSVP endpoint only accepts UUID keys, so
 * an anonymous answer can never overwrite a guest's personal one.
 */
export function getGuestResponseKey(guestId: string) {
  return `guest-${guestId}`;
}

function toGuestFields(
  input: InviteGuestInput,
  existingPeople: InviteGuestPerson[],
): InviteGuestFields {
  const existingIds = new Set(existingPeople.map((person) => person.id));

  return {
    displayName: input.displayName,
    group: input.group,
    note: input.note,
    people: input.people.map((person) => ({
      id: person.id && existingIds.has(person.id) ? person.id : randomUUID(),
      name: person.name,
    })),
    salutation: input.salutation,
  };
}

function toGuestResponse(
  guest: InviteGuest,
  response: InviteResponse | undefined | null,
): InviteGuestResponse | null {
  if (!response) {
    return null;
  }

  const personIds = new Set(guest.people.map((person) => person.id));

  return {
    answers: response.answers,
    attendingPersonIds: (response.attendingPersonIds ?? []).filter((id) => personIds.has(id)),
    updatedAt: response.updatedAt,
  };
}

function toManagedGuest(
  guest: InviteGuest,
  response: InviteResponse | undefined | null,
): ManagedInviteGuest {
  return {
    createdAt: guest.createdAt,
    displayName: guest.displayName,
    group: guest.group,
    id: guest.id,
    note: guest.note,
    people: guest.people,
    response: toGuestResponse(guest, response),
    salutation: guest.salutation,
    ...(guest.sentAt ? { sentAt: guest.sentAt } : {}),
    token: guest.token,
    updatedAt: guest.updatedAt,
  };
}

/** «2 из 3: Анна, Сергей» for the couple's answer lists; nothing for a guest of one. */
export function describeAttendance(guest: InviteGuest, attendingPersonIds: string[]) {
  if (guest.people.length < 2) {
    return undefined;
  }

  const attending = new Set(attendingPersonIds);
  const names = guest.people.flatMap((person, index) =>
    attending.has(person.id) ? [getGuestPersonLabel(person.name, index)] : [],
  );

  return names.length === 0
    ? "Никто не придёт"
    : `${names.length} из ${guest.people.length}: ${names.join(", ")}`;
}

function getPersonIds(guests: InviteGuest[]) {
  return new Set(guests.flatMap((guest) => guest.people.map((person) => person.id)));
}

/** Drops seats of deleted people or tables, so the plan never points at nothing. */
export function pruneAssignments(
  assignments: Record<string, string>,
  personIds: Set<string>,
  tableIds: Set<string>,
) {
  return Object.fromEntries(
    Object.entries(assignments).filter(
      ([personId, tableId]) => personIds.has(personId) && tableIds.has(tableId),
    ),
  );
}

function getGuestSeats(guest: InviteGuest, seating: InviteSeating): PersonalInviteSeat[] {
  const tableNames = new Map(seating.tables.map((table) => [table.id, table.name]));

  return guest.people.flatMap((person) => {
    const tableName = tableNames.get(seating.assignments[person.id] ?? "");

    return tableName ? [{ personId: person.id, tableName }] : [];
  });
}

/** "Стол 3", "3", "№ 3" or the couple's own table: names that give away no guest. */
const NUMBERED_TABLE = /^((стол\s*)?(№\s*)?\d+|стол молод[оё]ж[её]нов)$/i;

/**
 * Mini-map for the guest: shown once every table has a place on the hall plan
 * and the guest is seated. Names go out only for the guest's own table and for
 * number-only names, so other guests stay private.
 */
function getGuestHall(seats: PersonalInviteSeat[], guest: InviteGuest, seating: InviteSeating) {
  if (
    seats.length === 0 ||
    seating.tables.some((table) => table.x === undefined || table.y === undefined)
  ) {
    return undefined;
  }

  const myTableIds = new Set(guest.people.map((person) => seating.assignments[person.id]));

  return seating.tables.map((table) => ({
    capacity: table.capacity,
    isMine: myTableIds.has(table.id),
    // Other tables only by number: "Стол Петровых" would tell who else is coming.
    ...(myTableIds.has(table.id) || NUMBERED_TABLE.test(table.name.trim())
      ? { name: table.name }
      : {}),
    ...(table.rotation ? { rotation: table.rotation } : {}),
    ...(table.shape ? { shape: table.shape } : {}),
    ...(table.size ? { size: table.size } : {}),
    ...(table.width ? { width: table.width } : {}),
    x: table.x as number,
    y: table.y as number,
  }));
}

@Injectable()
export class GuestsService {
  constructor(
    private readonly inviteGuests: InviteGuestStore,
    private readonly inviteResponses: InviteResponseStore,
    private readonly inviteSeating: InviteSeatingStore,
    private readonly inviteSites: InviteSiteStore,
    private readonly sitesService: SitesService,
  ) {}

  async listGuests(ownerId: string, siteId: string) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const [guests, responses] = await Promise.all([
      this.inviteGuests.listGuestsBySite(siteId),
      this.inviteResponses.listGuestResponsesBySite(siteId),
    ]);
    const responsesByGuest = new Map(
      responses.flatMap((response) => (response.guestId ? [[response.guestId, response]] : [])),
    );

    return {
      guests: guests.map((guest) => toManagedGuest(guest, responsesByGuest.get(guest.id))),
      limit: INVITE_GUEST_LIMITS.guestsPerSite,
    };
  }

  async createGuests(ownerId: string, siteId: string, body: unknown) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const parsed = parseCreateInviteGuestsBody(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    const existingCount = await this.inviteGuests.countGuestsBySite(siteId);

    if (existingCount + parsed.value.guests.length > INVITE_GUEST_LIMITS.guestsPerSite) {
      throw new BadRequestException({
        error: `Можно добавить не больше ${INVITE_GUEST_LIMITS.guestsPerSite} приглашений.`,
      });
    }

    const startedAt = Date.now();
    // Offset createdAt by index so a pasted list keeps its order.
    const guests: InviteGuest[] = parsed.value.guests.map((input, index) => {
      const timestamp = new Date(startedAt + index).toISOString();

      return {
        ...toGuestFields(input, []),
        createdAt: timestamp,
        id: randomUUID(),
        siteId,
        token: createGuestToken(),
        updatedAt: timestamp,
      };
    });

    await this.inviteGuests.insertGuests(guests);

    return {
      guests: guests.map((guest) => toManagedGuest(guest, null)),
    };
  }

  async updateGuest(ownerId: string, siteId: string, guestId: string, body: unknown) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const parsed = parseInviteGuestInput(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    const existing = await this.getGuestOrThrow(siteId, guestId);
    const guest = await this.inviteGuests.updateGuest(
      siteId,
      guestId,
      toGuestFields(parsed.value, existing.people),
    );

    if (!guest) {
      throw new NotFoundException({ error: GUEST_NOT_FOUND_ERROR });
    }

    const response = await this.getGuestResponse(guest);

    // The answer lists show the guest's name and who comes: renamed people included.
    if (response) {
      const attendance = describeAttendance(guest, response.attendingPersonIds ?? []);

      if (response.guestName !== guest.displayName || response.attendance !== attendance) {
        await this.inviteResponses.updateGuestResponses(siteId, guestId, {
          attendance,
          guestName: guest.displayName,
        });
      }
    }

    return toManagedGuest(guest, response);
  }

  async regenerateGuestToken(ownerId: string, siteId: string, guestId: string) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const guest = await this.inviteGuests.updateGuest(siteId, guestId, {
      sentAt: null,
      token: createGuestToken(),
    });

    if (!guest) {
      throw new NotFoundException({ error: GUEST_NOT_FOUND_ERROR });
    }

    return toManagedGuest(guest, await this.getGuestResponse(guest));
  }

  /** Marks the link as sent, so a long list shows who still has to get one. */
  async markGuestSent(ownerId: string, siteId: string, guestId: string, isSent = true) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const guest = await this.inviteGuests.updateGuest(siteId, guestId, {
      // Cleared when the mark was set by mistake, e.g. a link copied but never sent.
      sentAt: isSent ? new Date().toISOString() : null,
    });

    if (!guest) {
      throw new NotFoundException({ error: GUEST_NOT_FOUND_ERROR });
    }

    return toManagedGuest(guest, await this.getGuestResponse(guest));
  }

  /** Bulk copy of unsent invitations: marks them all sent with one timestamp. */
  async markGuestsSent(ownerId: string, siteId: string, body: unknown) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const parsed = parseMarkGuestsSentBody(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    const sentAt = new Date().toISOString();

    await this.inviteGuests.markGuestsSent(siteId, parsed.value.guestIds, sentAt);

    return { guestIds: parsed.value.guestIds, sentAt };
  }

  async deleteGuest(ownerId: string, siteId: string, guestId: string) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    if (!(await this.inviteGuests.deleteGuest(siteId, guestId))) {
      throw new NotFoundException({ error: GUEST_NOT_FOUND_ERROR });
    }

    // An uninvited guest's answer must not stay in the lists and the Excel file.
    await this.inviteResponses.deleteResponse(siteId, getGuestResponseKey(guestId));

    return { id: guestId };
  }

  async getSeating(ownerId: string, siteId: string) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const [seating, guests] = await Promise.all([
      this.inviteSeating.getSeating(siteId),
      this.inviteGuests.listGuestsBySite(siteId),
    ]);

    return {
      ...seating,
      assignments: pruneAssignments(
        seating.assignments,
        getPersonIds(guests),
        new Set(seating.tables.map((table) => table.id)),
      ),
    };
  }

  async saveSeating(ownerId: string, siteId: string, body: unknown) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const parsed = parseSaveInviteSeatingBody(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    const { assignments, hall, objects, tables, version } = parsed.value;
    const tableIds = new Set(tables.map((table) => table.id));

    if (tableIds.size !== tables.length) {
      throw new BadRequestException({ error: "У столов повторяются идентификаторы." });
    }

    if (new Set(objects.map((object) => object.id)).size !== objects.length) {
      throw new BadRequestException({ error: "У объектов зала повторяются идентификаторы." });
    }

    const guests = await this.inviteGuests.listGuestsBySite(siteId);
    const saved = await this.inviteSeating.saveSeating(siteId, version, {
      assignments: pruneAssignments(assignments, getPersonIds(guests), tableIds),
      ...(hall ? { hall } : {}),
      objects,
      tables,
    });

    if (!saved) {
      throw new ConflictException({
        error:
          "Рассадку изменили в другой вкладке. Обновите страницу, чтобы не потерять изменения.",
      });
    }

    return saved;
  }

  async setSeatingVisibility(ownerId: string, siteId: string, body: unknown) {
    await this.sitesService.getOwnedSite(ownerId, siteId);

    const parsed = parseSeatingVisibilityBody(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    const site = await this.inviteSites.setInviteShowSeating(
      siteId,
      ownerId,
      parsed.value.showSeating,
    );

    if (!site) {
      throw new NotFoundException({ error: "Сайт не найден." });
    }

    return { showSeating: site.invite.showSeating === true };
  }

  async getPersonalInvite(token: string): Promise<PersonalInvite> {
    const guest = await this.getGuestByTokenOrThrow(token);
    const site = await this.sitesService.getPublishedSiteForClient(guest.siteId);

    if (!site) {
      throw new NotFoundException({ error: NOT_FOUND_ERROR });
    }

    return { guest: await this.toPersonalGuest(guest, site.invite.showSeating === true), site };
  }

  /**
   * The owner's look at a guest's personal page, before publication too: the same
   * greeting, seat and hall map the guest will get.
   */
  async previewPersonalInvite(
    ownerId: string,
    siteId: string,
    guestId: string,
  ): Promise<PersonalInvite> {
    // Ownership first: a stranger must not learn which guest ids exist.
    const site = await this.sitesService.getManagedSite(ownerId, siteId);
    const guest = await this.getGuestOrThrow(siteId, guestId);

    return { guest: await this.toPersonalGuest(guest, site.invite.showSeating === true), site };
  }

  private async toPersonalGuest(guest: InviteGuest, showSeating: boolean) {
    const [response, seating] = await Promise.all([
      this.getGuestResponse(guest),
      showSeating ? this.inviteSeating.getSeating(guest.siteId) : null,
    ]);

    return {
      displayName: guest.displayName,
      id: guest.id,
      people: guest.people,
      response: toGuestResponse(guest, response),
      salutation: guest.salutation,
      ...(seating ? this.getSeatingForGuest(guest, seating) : {}),
    };
  }

  async savePersonalResponse(token: string, body: unknown) {
    const guest = await this.getGuestByTokenOrThrow(token);
    const site = await this.inviteSites.getInviteSite(guest.siteId);

    if (!site || !site.isPublished || isInviteAccessExpired(site.invite.date)) {
      throw new NotFoundException({ error: NOT_FOUND_ERROR });
    }

    if (!site.invite.showRsvp) {
      throw new BadRequestException({ error: "Форма ответов отключена." });
    }

    const parsed = parsePersonalRsvpBody(body);

    if (!parsed.ok) {
      throw new BadRequestException({ error: parsed.error });
    }

    const personIds = new Set(guest.people.map((person) => person.id));
    const attendingPersonIds = [...new Set(parsed.value.attendingPersonIds)].filter((id) =>
      personIds.has(id),
    );
    const attendance = describeAttendance(guest, attendingPersonIds);
    const saved = await this.inviteResponses.upsertResponse({
      answers: parseRsvpAnswers(parsed.value.answers, site.invite.rsvpQuestions),
      ...(attendance ? { attendance } : {}),
      attendingPersonIds,
      guestId: guest.id,
      guestName: guest.displayName,
      responseKey: getGuestResponseKey(guest.id),
      siteId: guest.siteId,
    });

    return {
      response: toGuestResponse(guest, saved),
    };
  }

  private getSeatingForGuest(guest: InviteGuest, seating: InviteSeating) {
    const seats = getGuestSeats(guest, seating);
    const hall = getGuestHall(seats, guest, seating);

    return hall
      ? {
          hall,
          ...(seating.hall ? { hallSize: seating.hall } : {}),
          // Landmarks carry no personal data: only shapes and the couple's captions.
          hallObjects: seating.objects.map(({ id, ...object }) => {
            void id;
            return object;
          }),
          seats,
        }
      : { seats };
  }

  private getGuestResponse(guest: InviteGuest) {
    return this.inviteResponses.getResponse(guest.siteId, getGuestResponseKey(guest.id));
  }

  private async getGuestOrThrow(siteId: string, guestId: string) {
    const guest = await this.inviteGuests.getGuest(siteId, guestId);

    if (!guest) {
      throw new NotFoundException({ error: GUEST_NOT_FOUND_ERROR });
    }

    return guest;
  }

  private async getGuestByTokenOrThrow(token: string) {
    const guest = INVITE_GUEST_TOKEN_PATTERN.test(token)
      ? await this.inviteGuests.getGuestByToken(token)
      : null;

    if (!guest) {
      throw new NotFoundException({ error: NOT_FOUND_ERROR });
    }

    return guest;
  }
}
