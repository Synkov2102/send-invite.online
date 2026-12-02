import { randomUUID } from "crypto";
import { Injectable } from "@nestjs/common";
import { lazyOnce } from "../database/lazy-once";
import { MongoDbService } from "../database/mongodb.service";

export type InviteResponseAnswer = {
  question: string;
  questionIndex: number;
  values: string[];
};

export type InviteResponse = {
  answers: InviteResponseAnswer[];
  /** Personal links of a family: «2 из 3: Анна, Сергей», ready for the couple's lists. */
  attendance?: string;
  /** Set only for personal-link responses: who of the guest's party comes. */
  attendingPersonIds?: string[];
  createdAt: string;
  /** Set only for personal-link responses; `responseKey` then equals it. */
  guestId?: string;
  guestName: string;
  id: string;
  responseKey: string;
  siteId: string;
  updatedAt: string;
};

type InviteResponseDocument = InviteResponse & {
  _id: string;
};

function toResponse(document: InviteResponseDocument): InviteResponse {
  return {
    answers: document.answers,
    ...(document.attendance ? { attendance: document.attendance } : {}),
    ...(document.attendingPersonIds ? { attendingPersonIds: document.attendingPersonIds } : {}),
    createdAt: document.createdAt,
    ...(document.guestId ? { guestId: document.guestId } : {}),
    guestName: document.guestName,
    id: document.id,
    responseKey: document.responseKey,
    siteId: document.siteId,
    updatedAt: document.updatedAt,
  };
}

@Injectable()
export class InviteResponseStore {
  private readonly ensureIndexes = lazyOnce(() => this.ensureResponseIndexes());

  constructor(private readonly mongoDb: MongoDbService) {}

  private async getCollection() {
    const db = await this.mongoDb.getDb();

    return db.collection<InviteResponseDocument>("invite_responses");
  }

  private async ensureResponseIndexes() {
    const collection = await this.getCollection();

    await collection.createIndex({ siteId: 1, responseKey: 1 }, { unique: true });
    await collection.createIndex({ siteId: 1, createdAt: -1 });
  }

  /**
   * Upserts by (siteId, responseKey). New guests are refused once the site
   * reaches `maxResponses` — edits of existing answers stay allowed, so a flood
   * can never grow a site beyond the cap. Without `maxResponses` there is no
   * cap: personal-link responses are bounded by the owner's guest list.
   */
  async upsertResponse(input: {
    answers: InviteResponseAnswer[];
    attendance?: string;
    attendingPersonIds?: string[];
    guestId?: string;
    guestName: string;
    maxResponses?: number;
    responseKey: string;
    siteId: string;
  }) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const existing = await collection.findOne({
      responseKey: input.responseKey,
      siteId: input.siteId,
    });

    if (!existing && input.maxResponses !== undefined) {
      const total = await collection.countDocuments(
        { siteId: input.siteId },
        { limit: input.maxResponses },
      );

      if (total >= input.maxResponses) {
        return null;
      }
    }

    const now = new Date().toISOString();
    const { maxResponses, ...fields } = input;
    void maxResponses;
    const response: InviteResponse = {
      ...fields,
      createdAt: existing?.createdAt ?? now,
      id: existing?.id ?? randomUUID(),
      updatedAt: now,
    };

    await collection.updateOne(
      {
        responseKey: input.responseKey,
        siteId: input.siteId,
      },
      {
        $set: response,
        $setOnInsert: {
          _id: response.id,
        },
      },
      { upsert: true },
    );

    return response;
  }

  async getResponse(siteId: string, responseKey: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const response = await collection.findOne({ responseKey, siteId });

    return response ? toResponse(response) : null;
  }

  /** Keeps a personal answer in step with the guest after the couple edits them. */
  async updateGuestResponses(
    siteId: string,
    guestId: string,
    fields: { attendance?: string; guestName: string },
  ) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    await collection.updateMany(
      { guestId, siteId },
      fields.attendance
        ? { $set: { attendance: fields.attendance, guestName: fields.guestName } }
        : { $set: { guestName: fields.guestName }, $unset: { attendance: "" } },
    );
  }

  async deleteResponse(siteId: string, responseKey: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    await collection.deleteOne({ responseKey, siteId });
  }

  async deleteResponsesBySite(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    await collection.deleteMany({ siteId });
  }

  async listResponsesBySite(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const responses = await collection.find({ siteId }).sort({ createdAt: -1 }).toArray();

    return responses.map(toResponse);
  }

  /** Only the answers given on personal links: the guest list needs no others. */
  async listGuestResponsesBySite(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const responses = await collection.find({ guestId: { $exists: true }, siteId }).toArray();

    return responses.map(toResponse);
  }

  async countResponsesBySites(siteIds: string[]) {
    if (siteIds.length === 0) {
      return new Map<string, number>();
    }

    await this.ensureIndexes();

    const collection = await this.getCollection();
    const counts = await collection
      .aggregate<{ _id: string; count: number }>([
        { $match: { siteId: { $in: siteIds } } },
        { $group: { _id: "$siteId", count: { $sum: 1 } } },
      ])
      .toArray();

    return new Map(counts.map((item) => [item._id, item.count]));
  }
}
