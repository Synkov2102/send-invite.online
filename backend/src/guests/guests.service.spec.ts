import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { INVITE_GUEST_LIMITS, INVITE_GUEST_TOKEN_PATTERN } from "@invite/shared";
import { InviteResponseStore } from "../sites/invite-response.store";
import { InviteSiteStore } from "../sites/invite-site.store";
import { SitesService } from "../sites/sites.service";
import { createGuestToken, getGuestResponseKey, GuestsService } from "./guests.service";
import { InviteGuestStore, type InviteGuest } from "./invite-guest.store";
import { EMPTY_SEATING, InviteSeatingStore } from "./invite-seating.store";

const TOKEN = "AbCdEfGh_-12";

function makeGuest(overrides: Partial<InviteGuest> = {}): InviteGuest {
  return {
    createdAt: "2026-11-01T00:00:00.000Z",
    displayName: "Анна и Сергей",
    group: "",
    id: "guest-1",
    note: "",
    people: [
      { id: "person-anna", name: "Анна" },
      { id: "person-sergey", name: "Сергей" },
    ],
    salutation: "Дорогие",
    siteId: "site-1",
    token: TOKEN,
    updatedAt: "2026-11-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeStoredSite(invite: Record<string, unknown> = {}) {
  return {
    id: "site-1",
    invite: {
      date: "2099-06-20",
      rsvpQuestions: [{ options: ["Да", "Нет"], title: "Придёте?", type: "single" }],
      showRsvp: true,
      ...invite,
    },
    isPaid: true,
    isPublished: true,
    ownerId: "owner-1",
  };
}

describe("GuestsService", () => {
  let service: GuestsService;
  let inviteGuests: Record<string, jest.Mock>;
  let inviteResponses: Record<string, jest.Mock>;
  let inviteSeating: { getSeating: jest.Mock; saveSeating: jest.Mock };
  let inviteSites: { getInviteSite: jest.Mock; setInviteShowSeating: jest.Mock };
  let sitesService: {
    getManagedSite: jest.Mock;
    getOwnedSite: jest.Mock;
    getPublishedSiteForClient: jest.Mock;
  };

  beforeEach(async () => {
    inviteGuests = {
      countGuestsBySite: jest.fn().mockResolvedValue(0),
      deleteGuest: jest.fn().mockResolvedValue(true),
      markGuestsSent: jest.fn().mockResolvedValue(undefined),
      getGuest: jest.fn().mockResolvedValue(makeGuest()),
      getGuestByToken: jest.fn().mockResolvedValue(makeGuest()),
      insertGuests: jest.fn().mockResolvedValue(undefined),
      listGuestsBySite: jest.fn().mockResolvedValue([]),
      updateGuest: jest.fn(),
    };
    inviteResponses = {
      getResponse: jest.fn().mockResolvedValue(null),
      listGuestResponsesBySite: jest.fn().mockResolvedValue([]),
      deleteResponse: jest.fn().mockResolvedValue(undefined),
      updateGuestResponses: jest.fn().mockResolvedValue(undefined),
      upsertResponse: jest.fn().mockImplementation(async (input) => ({
        ...input,
        createdAt: "2026-11-02T00:00:00.000Z",
        id: "response-1",
        updatedAt: "2026-11-02T00:00:00.000Z",
      })),
    };
    inviteSeating = {
      getSeating: jest.fn().mockResolvedValue(EMPTY_SEATING),
      saveSeating: jest.fn().mockImplementation(async (_siteId, version, seating) => ({
        ...seating,
        version: version + 1,
      })),
    };
    inviteSites = {
      getInviteSite: jest.fn().mockResolvedValue(makeStoredSite()),
      setInviteShowSeating: jest
        .fn()
        .mockImplementation(async (_siteId, _ownerId, showSeating) =>
          makeStoredSite({ showSeating }),
        ),
    };
    sitesService = {
      getOwnedSite: jest.fn().mockResolvedValue(makeStoredSite()),
      getManagedSite: jest.fn(),
      getPublishedSiteForClient: jest.fn().mockResolvedValue({ id: "site-1", invite: {} }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        GuestsService,
        { provide: InviteGuestStore, useValue: inviteGuests },
        { provide: InviteResponseStore, useValue: inviteResponses },
        { provide: InviteSeatingStore, useValue: inviteSeating },
        { provide: InviteSiteStore, useValue: inviteSites },
        { provide: SitesService, useValue: sitesService },
      ],
    }).compile();

    service = moduleRef.get(GuestsService);
  });

  it("creates tokens that match the public token pattern", () => {
    for (let index = 0; index < 20; index += 1) {
      expect(createGuestToken()).toMatch(INVITE_GUEST_TOKEN_PATTERN);
    }
  });

  describe("getPersonalInvite", () => {
    it("rejects malformed tokens without hitting the store", async () => {
      await expect(service.getPersonalInvite("../etc")).rejects.toBeInstanceOf(NotFoundException);
      expect(inviteGuests.getGuestByToken).not.toHaveBeenCalled();
    });

    it("returns 404 while the site is not published or has expired", async () => {
      sitesService.getPublishedSiteForClient.mockResolvedValue(null);

      await expect(service.getPersonalInvite(TOKEN)).rejects.toBeInstanceOf(NotFoundException);
    });

    it("returns only this guest and drops attendance of removed people", async () => {
      inviteResponses.getResponse.mockResolvedValue({
        answers: [],
        attendingPersonIds: ["person-anna", "person-removed"],
        guestId: "guest-1",
        updatedAt: "2026-11-02T00:00:00.000Z",
      });

      const result = await service.getPersonalInvite(TOKEN);

      expect(inviteResponses.getResponse).toHaveBeenCalledWith("site-1", "guest-guest-1");
      expect(result.site).toEqual({ id: "site-1", invite: {} });
      expect(result.guest).toEqual({
        displayName: "Анна и Сергей",
        id: "guest-1",
        people: makeGuest().people,
        response: {
          answers: [],
          attendingPersonIds: ["person-anna"],
          updatedAt: "2026-11-02T00:00:00.000Z",
        },
        salutation: "Дорогие",
      });
      expect(result.guest).not.toHaveProperty("token");
      expect(result.guest).not.toHaveProperty("note");
    });
  });

  describe("seats on the personal invite", () => {
    const seating = {
      assignments: { "person-anna": "table-1", "person-sergey": "table-kids" },
      tables: [
        { capacity: 10, id: "table-1", name: "Стол 5" },
        { capacity: 6, id: "table-kids", name: "Детский стол" },
      ],
      version: 3,
    };

    it("are hidden until the owner turns seating on", async () => {
      inviteSeating.getSeating.mockResolvedValue(seating);
      sitesService.getPublishedSiteForClient.mockResolvedValue({ id: "site-1", invite: {} });

      const result = await service.getPersonalInvite(TOKEN);

      expect(result.guest).not.toHaveProperty("seats");
      expect(inviteSeating.getSeating).not.toHaveBeenCalled();
    });

    it("list only this guest's seated people with table names", async () => {
      inviteSeating.getSeating.mockResolvedValue({
        ...seating,
        assignments: { ...seating.assignments, "someone-else": "table-1" },
      });
      sitesService.getPublishedSiteForClient.mockResolvedValue({
        id: "site-1",
        invite: { showSeating: true },
      });

      const result = await service.getPersonalInvite(TOKEN);

      expect(result.guest.seats).toEqual([
        { personId: "person-anna", tableName: "Стол 5" },
        { personId: "person-sergey", tableName: "Детский стол" },
      ]);
    });
  });

  describe("hall mini-map on the personal invite", () => {
    beforeEach(() => {
      sitesService.getPublishedSiteForClient.mockResolvedValue({
        id: "site-1",
        invite: { showSeating: true },
      });
    });

    it("marks the guest's tables and carries no names", async () => {
      inviteSeating.getSeating.mockResolvedValue({
        assignments: { "person-anna": "t1" },
        hall: { length: 12, width: 20 },
        objects: [
          {
            height: 14,
            id: "stage-1",
            kind: "stage",
            label: "Сцена и президиум",
            width: 30,
            x: 50,
            y: 10,
          },
        ],
        tables: [
          { capacity: 10, id: "t1", name: "Стол 1", shape: "round", x: 20, y: 30 },
          {
            capacity: 8,
            id: "t2",
            name: "Стол Петровых",
            rotation: 90,
            shape: "rect",
            width: 30,
            x: 70,
            y: 30,
          },
          { capacity: 6, id: "t3", name: "стол № 3", x: 40, y: 60 },
          { capacity: 2, id: "t4", name: "Стол молодожёнов", x: 50, y: 20 },
        ],
        version: 1,
      });

      const { guest } = await service.getPersonalInvite(TOKEN);

      expect(guest.hallSize).toEqual({ length: 12, width: 20 });
      expect(guest.hallObjects).toEqual([
        { height: 14, kind: "stage", label: "Сцена и президиум", width: 30, x: 50, y: 10 },
      ]);
      expect(guest.hall).toEqual([
        { capacity: 10, isMine: true, name: "Стол 1", shape: "round", x: 20, y: 30 },
        { capacity: 8, isMine: false, rotation: 90, shape: "rect", width: 30, x: 70, y: 30 },
        { capacity: 6, isMine: false, name: "стол № 3", x: 40, y: 60 },
        { capacity: 2, isMine: false, name: "Стол молодожёнов", x: 50, y: 20 },
      ]);
      expect(JSON.stringify(guest.hall)).not.toContain("Петровых");
    });

    it("is left out until every table is placed on the plan", async () => {
      inviteSeating.getSeating.mockResolvedValue({
        assignments: { "person-anna": "t1" },
        tables: [
          { capacity: 10, id: "t1", name: "Стол 1", x: 20, y: 30 },
          { capacity: 8, id: "t2", name: "Стол 2" },
        ],
        version: 1,
      });

      const { guest } = await service.getPersonalInvite(TOKEN);

      expect(guest.seats).toHaveLength(1);
      expect(guest).not.toHaveProperty("hall");
    });

    it("is left out for a guest without a seat", async () => {
      inviteSeating.getSeating.mockResolvedValue({
        assignments: {},
        tables: [{ capacity: 10, id: "t1", name: "Стол 1", x: 20, y: 30 }],
        version: 1,
      });

      const { guest } = await service.getPersonalInvite(TOKEN);

      expect(guest.seats).toEqual([]);
      expect(guest).not.toHaveProperty("hall");
    });
  });

  describe("setSeatingVisibility", () => {
    it("turns showing tables to guests on and off for the owner", async () => {
      await expect(
        service.setSeatingVisibility("owner-1", "site-1", { showSeating: true }),
      ).resolves.toEqual({ showSeating: true });
      expect(inviteSites.setInviteShowSeating).toHaveBeenCalledWith("site-1", "owner-1", true);
    });

    it("rejects a body without a boolean flag", async () => {
      await expect(
        service.setSeatingVisibility("owner-1", "site-1", { showSeating: "yes" }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(inviteSites.setInviteShowSeating).not.toHaveBeenCalled();
    });

    it("checks ownership first", async () => {
      sitesService.getOwnedSite.mockRejectedValue(new ForbiddenException());

      await expect(
        service.setSeatingVisibility("intruder", "site-1", { showSeating: true }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(inviteSites.setInviteShowSeating).not.toHaveBeenCalled();
    });
  });

  describe("saveSeating", () => {
    const table = { capacity: 10, id: "table-1", name: "Стол 1" };

    beforeEach(() => {
      inviteGuests.listGuestsBySite.mockResolvedValue([makeGuest()]);
    });

    it("drops seats of unknown people and tables", async () => {
      await service.saveSeating("owner-1", "site-1", {
        assignments: {
          "person-anna": "table-1",
          "person-gone": "table-1",
          "person-sergey": "table-gone",
        },
        tables: [table],
        version: 2,
      });

      expect(inviteSeating.saveSeating).toHaveBeenCalledWith("site-1", 2, {
        assignments: { "person-anna": "table-1" },
        objects: [],
        tables: [table],
      });
    });

    it("saves the hall size and shape and gives them to the guest", async () => {
      const hall = {
        length: 14,
        outline: [
          { x: 0, y: 0 },
          { x: 16, y: 0 },
          { x: 16, y: 6 },
          { x: 22, y: 6 },
          { x: 22, y: 14 },
          { x: 0, y: 14 },
        ],
        width: 22,
      };

      await service.saveSeating("owner-1", "site-1", {
        assignments: {},
        hall,
        tables: [table],
        version: 1,
      });

      expect(inviteSeating.saveSeating.mock.calls[0][2].hall).toEqual(hall);

      await expect(
        service.saveSeating("owner-1", "site-1", {
          assignments: {},
          hall: { length: 3, width: 22 },
          tables: [],
          version: 2,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.saveSeating("owner-1", "site-1", {
          assignments: {},
          hall: {
            length: 14,
            outline: [
              { x: 0, y: 0 },
              { x: 5, y: 5 },
            ],
            width: 22,
          },
          tables: [],
          version: 2,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("saves hall objects and rejects unknown kinds", async () => {
      const stage = { height: 14, id: "stage-1", kind: "stage", width: 30, x: 50, y: 10 };

      await service.saveSeating("owner-1", "site-1", {
        assignments: {},
        objects: [stage],
        tables: [table],
        version: 1,
      });

      expect(inviteSeating.saveSeating.mock.calls[0][2].objects).toEqual([stage]);

      await expect(
        service.saveSeating("owner-1", "site-1", {
          assignments: {},
          objects: [{ ...stage, kind: "pool" }],
          tables: [],
          version: 2,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("reports a conflict when another tab saved first", async () => {
      inviteSeating.saveSeating.mockResolvedValue(null);

      await expect(
        service.saveSeating("owner-1", "site-1", { assignments: {}, tables: [table], version: 1 }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it("rejects duplicate table ids and invalid capacity", async () => {
      await expect(
        service.saveSeating("owner-1", "site-1", {
          assignments: {},
          tables: [table, table],
          version: 0,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.saveSeating("owner-1", "site-1", {
          assignments: {},
          tables: [{ ...table, capacity: 0 }],
          version: 0,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(inviteSeating.saveSeating).not.toHaveBeenCalled();
    });

    it("checks ownership before reading the guest list", async () => {
      sitesService.getOwnedSite.mockRejectedValue(new ForbiddenException());

      await expect(service.getSeating("intruder", "site-1")).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(inviteSeating.getSeating).not.toHaveBeenCalled();
    });
  });

  describe("savePersonalResponse", () => {
    const body = {
      answers: [{ questionIndex: 0, values: ["Да"] }],
      attendingPersonIds: ["person-sergey", "person-sergey", "someone-else"],
    };

    it("binds the answer to the guest without the public response cap", async () => {
      await service.savePersonalResponse(TOKEN, body);

      const input = inviteResponses.upsertResponse.mock.calls[0][0];

      expect(input).toMatchObject({
        attendance: "1 из 2: Сергей",
        attendingPersonIds: ["person-sergey"],
        guestId: "guest-1",
        guestName: "Анна и Сергей",
        responseKey: getGuestResponseKey("guest-1"),
        siteId: "site-1",
      });
      expect(input.maxResponses).toBeUndefined();
    });

    it("uses a response key the anonymous RSVP endpoint can never send", () => {
      expect(getGuestResponseKey("1b4e28ba-2fa1-41d2-883f-0016d3cca427")).not.toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });

    it("refuses answers when the RSVP form is disabled", async () => {
      inviteSites.getInviteSite.mockResolvedValue(makeStoredSite({ showRsvp: false }));

      await expect(service.savePersonalResponse(TOKEN, body)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(inviteResponses.upsertResponse).not.toHaveBeenCalled();
    });

    it("refuses answers once invite access has expired", async () => {
      inviteSites.getInviteSite.mockResolvedValue(makeStoredSite({ date: "2020-01-01" }));

      await expect(service.savePersonalResponse(TOKEN, body)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it("refuses answers for unpublished sites", async () => {
      inviteSites.getInviteSite.mockResolvedValue({ ...makeStoredSite(), isPublished: false });

      await expect(service.savePersonalResponse(TOKEN, body)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe("owner actions", () => {
    const input = {
      displayName: "Мария",
      people: [{ name: "Мария" }],
      salutation: "Дорогая",
    };

    it("checks site ownership before listing guests", async () => {
      sitesService.getOwnedSite.mockRejectedValue(new ForbiddenException());

      await expect(service.listGuests("intruder", "site-1")).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(inviteGuests.listGuestsBySite).not.toHaveBeenCalled();
    });

    it("allows building the guest list before the site is paid", async () => {
      sitesService.getOwnedSite.mockResolvedValue({ ...makeStoredSite(), isPaid: false });

      const result = await service.createGuests("owner-1", "site-1", { guests: [input] });

      expect(result.guests).toHaveLength(1);
      expect(result.guests[0].token).toMatch(INVITE_GUEST_TOKEN_PATTERN);
      expect(inviteGuests.insertGuests).toHaveBeenCalledTimes(1);
    });

    it("keeps the order of a pasted list", async () => {
      const result = await service.createGuests("owner-1", "site-1", {
        guests: [input, { ...input, displayName: "Олег", salutation: "Дорогой" }],
      });

      expect(result.guests[0].createdAt < result.guests[1].createdAt).toBe(true);
    });

    it("rejects lists beyond the per-site limit", async () => {
      inviteGuests.countGuestsBySite.mockResolvedValue(INVITE_GUEST_LIMITS.guestsPerSite);

      await expect(
        service.createGuests("owner-1", "site-1", { guests: [input] }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(inviteGuests.insertGuests).not.toHaveBeenCalled();
    });

    it("rejects an unknown salutation", async () => {
      await expect(
        service.createGuests("owner-1", "site-1", {
          guests: [{ ...input, salutation: "Эй" }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("keeps known person ids on update and issues new ones otherwise", async () => {
      inviteGuests.updateGuest.mockImplementation(async (_siteId, _guestId, fields) => ({
        ...makeGuest(),
        ...fields,
      }));

      await service.updateGuest("owner-1", "site-1", "guest-1", {
        displayName: "Анна, Сергей и Миша",
        people: [
          { id: "person-anna", name: "Анна" },
          { id: "forged-id", name: "Миша" },
        ],
        salutation: "Дорогие",
      });

      const people = inviteGuests.updateGuest.mock.calls[0][2].people;

      expect(people[0].id).toBe("person-anna");
      expect(people[1].id).not.toBe("forged-id");
    });

    it("updates the guest's answer only when the name or the people change", async () => {
      inviteGuests.updateGuest.mockImplementation(async (_siteId, _guestId, fields) => ({
        ...makeGuest(),
        ...fields,
      }));
      inviteResponses.getResponse.mockResolvedValue({
        answers: [],
        attendance: "1 из 2: Сергей",
        attendingPersonIds: ["person-sergey"],
        guestName: "Анна и Сергей",
        updatedAt: "2026-11-02T00:00:00.000Z",
      });
      const people = makeGuest().people;

      await service.updateGuest("owner-1", "site-1", "guest-1", {
        displayName: makeGuest().displayName,
        people,
        salutation: "Дорогие",
      });
      expect(inviteResponses.updateGuestResponses).not.toHaveBeenCalled();

      await service.updateGuest("owner-1", "site-1", "guest-1", {
        displayName: "Анна и Серёжа Ивановы",
        people: [people[0], { id: "person-sergey", name: "Серёжа" }],
        salutation: "Дорогие",
      });
      expect(inviteResponses.updateGuestResponses).toHaveBeenCalledWith("site-1", "guest-1", {
        attendance: "1 из 2: Серёжа",
        guestName: "Анна и Серёжа Ивановы",
      });
    });

    it("deletes the guest's answer with the guest", async () => {
      await service.deleteGuest("owner-1", "site-1", "guest-1");

      expect(inviteResponses.deleteResponse).toHaveBeenCalledWith(
        "site-1",
        getGuestResponseKey("guest-1"),
      );
    });

    it("marks a link as sent and forgets it when a new link is issued", async () => {
      inviteGuests.updateGuest.mockImplementation(async (_siteId, _guestId, fields) => ({
        ...makeGuest(),
        ...fields,
        ...(fields.sentAt ? { sentAt: fields.sentAt } : { sentAt: undefined }),
      }));

      const sent = await service.markGuestSent("owner-1", "site-1", "guest-1");

      expect(sitesService.getOwnedSite).toHaveBeenCalledWith("owner-1", "site-1");
      expect(sent.sentAt).toEqual(expect.any(String));

      await service.regenerateGuestToken("owner-1", "site-1", "guest-1");

      expect(inviteGuests.updateGuest).toHaveBeenLastCalledWith(
        "site-1",
        "guest-1",
        expect.objectContaining({ sentAt: null }),
      );
    });

    it("marks many guests sent at once, only after checking the owner", async () => {
      const result = await service.markGuestsSent("owner-1", "site-1", {
        guestIds: ["guest-1", "guest-2"],
      });

      expect(sitesService.getOwnedSite).toHaveBeenCalledWith("owner-1", "site-1");
      expect(inviteGuests.markGuestsSent).toHaveBeenCalledWith(
        "site-1",
        ["guest-1", "guest-2"],
        result.sentAt,
      );
      await expect(
        service.markGuestsSent("owner-1", "site-1", { guestIds: [] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("previews a guest's page for the owner, unpublished site included", async () => {
      sitesService.getManagedSite.mockResolvedValue({
        ...makeStoredSite({ showSeating: false }),
        isPublished: false,
      });

      const invite = await service.previewPersonalInvite("owner-1", "site-1", "guest-1");

      expect(sitesService.getManagedSite).toHaveBeenCalledWith("owner-1", "site-1");
      expect(invite.guest.displayName).toBe("Анна и Сергей");
      expect(invite.guest.seats).toBeUndefined();
    });

    it("clears the sent mark when the couple takes it back", async () => {
      inviteGuests.updateGuest.mockImplementation(async (_siteId, _guestId, fields) => ({
        ...makeGuest(),
        ...fields,
      }));

      const guest = await service.markGuestSent("owner-1", "site-1", "guest-1", false);

      expect(inviteGuests.updateGuest).toHaveBeenCalledWith("site-1", "guest-1", { sentAt: null });
      expect(guest.sentAt).toBeUndefined();
    });

    it("issues a fresh token on regenerate", async () => {
      inviteGuests.updateGuest.mockImplementation(async (_siteId, _guestId, fields) => ({
        ...makeGuest(),
        ...fields,
      }));

      const result = await service.regenerateGuestToken("owner-1", "site-1", "guest-1");

      expect(result.token).toMatch(INVITE_GUEST_TOKEN_PATTERN);
      expect(result.token).not.toBe(TOKEN);
    });
  });
});
