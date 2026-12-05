import { Injectable } from "@nestjs/common";
import type { InviteGuestPerson } from "@invite/shared";
import { lazyOnce } from "../database/lazy-once";
import { MongoDbService } from "../database/mongodb.service";

export type InviteGuest = {
  createdAt: string;
  displayName: string;
  group: string;
  id: string;
  note: string;
  people: InviteGuestPerson[];
  salutation: string;
  /** When the couple last copied or shared the link. */
  sentAt?: string;
  siteId: string;
  token: string;
  updatedAt: string;
};

export type InviteGuestFields = Pick<
  InviteGuest,
  "displayName" | "group" | "note" | "people" | "salutation"
>;

type InviteGuestDocument = Omit<InviteGuest, "sentAt"> & {
  _id: string;
  sentAt?: string | null;
};

function toGuest(document: InviteGuestDocument): InviteGuest {
  return {
    createdAt: document.createdAt,
    displayName: document.displayName,
    group: document.group,
    id: document.id,
    note: document.note,
    people: document.people,
    salutation: document.salutation,
    ...(document.sentAt ? { sentAt: document.sentAt } : {}),
    siteId: document.siteId,
    token: document.token,
    updatedAt: document.updatedAt,
  };
}

@Injectable()
export class InviteGuestStore {
  private readonly ensureIndexes = lazyOnce(() => this.ensureGuestIndexes());

  constructor(private readonly mongoDb: MongoDbService) {}

  private async getCollection() {
    const db = await this.mongoDb.getDb();

    return db.collection<InviteGuestDocument>("invite_guests");
  }

  private async ensureGuestIndexes() {
    const collection = await this.getCollection();

    await collection.createIndex({ token: 1 }, { unique: true });
    await collection.createIndex({ siteId: 1, createdAt: 1 });
  }

  async listGuestsBySite(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const guests = await collection.find({ siteId }).sort({ createdAt: 1, _id: 1 }).toArray();

    return guests.map(toGuest);
  }

  async countGuestsBySite(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    return collection.countDocuments({ siteId });
  }

  async insertGuests(guests: InviteGuest[]) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    await collection.insertMany(guests.map((guest) => ({ ...guest, _id: guest.id })));
  }

  async getGuest(siteId: string, guestId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const guest = await collection.findOne({ id: guestId, siteId });

    return guest ? toGuest(guest) : null;
  }

  async getGuestByToken(token: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const guest = await collection.findOne({ token });

    return guest ? toGuest(guest) : null;
  }

  async updateGuest(
    siteId: string,
    guestId: string,
    // `sentAt: null` clears the mark: a new link has not been sent yet.
    update: Partial<InviteGuestFields> & { sentAt?: string | null; token?: string },
  ) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const guest = await collection.findOneAndUpdate(
      { id: guestId, siteId },
      { $set: { ...update, updatedAt: new Date().toISOString() } },
      { returnDocument: "after" },
    );

    return guest ? toGuest(guest) : null;
  }

  /** Marks several of the site's guests sent at once; others' ids are ignored. */
  async markGuestsSent(siteId: string, guestIds: string[], sentAt: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    await collection.updateMany(
      { id: { $in: guestIds }, siteId },
      { $set: { sentAt, updatedAt: sentAt } },
    );
  }

  async deleteGuestsBySite(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    await collection.deleteMany({ siteId });
  }

  async deleteGuest(siteId: string, guestId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const result = await collection.deleteOne({ id: guestId, siteId });

    return result.deletedCount === 1;
  }
}
