import { Injectable } from "@nestjs/common";
import type { InviteHall, InviteHallObject, InviteSeating, InviteTable } from "@invite/shared";
import { lazyOnce } from "../database/lazy-once";
import { MongoDbService } from "../database/mongodb.service";

type InviteSeatingDocument = InviteSeating & {
  _id: string;
  siteId: string;
  updatedAt: string;
};

export const EMPTY_SEATING: InviteSeating = {
  assignments: {},
  objects: [],
  tables: [],
  version: 0,
};

function toSeating(document: InviteSeatingDocument): InviteSeating {
  return {
    assignments: document.assignments,
    ...(document.hall ? { hall: document.hall } : {}),
    // Plans saved before hall objects existed have none.
    objects: document.objects ?? [],
    tables: document.tables,
    version: document.version,
  };
}

/** One document per site: the planner edits the whole plan at once. */
@Injectable()
export class InviteSeatingStore {
  private readonly ensureIndexes = lazyOnce(() => this.ensureSeatingIndexes());

  constructor(private readonly mongoDb: MongoDbService) {}

  private async getCollection() {
    const db = await this.mongoDb.getDb();

    return db.collection<InviteSeatingDocument>("invite_seating");
  }

  private async ensureSeatingIndexes() {
    const collection = await this.getCollection();

    await collection.createIndex({ siteId: 1 }, { unique: true });
  }

  async deleteSeating(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();

    await collection.deleteOne({ siteId });
  }

  async getSeating(siteId: string) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const seating = await collection.findOne({ siteId });

    return seating ? toSeating(seating) : EMPTY_SEATING;
  }

  /** Returns null when `expectedVersion` is stale — another tab saved first. */
  async saveSeating(
    siteId: string,
    expectedVersion: number,
    seating: {
      assignments: Record<string, string>;
      hall?: InviteHall;
      objects: InviteHallObject[];
      tables: InviteTable[];
    },
  ) {
    await this.ensureIndexes();

    const collection = await this.getCollection();
    const next = {
      ...seating,
      siteId,
      updatedAt: new Date().toISOString(),
      version: expectedVersion + 1,
    };

    if (expectedVersion === 0) {
      try {
        await collection.insertOne({ ...next, _id: siteId });

        return toSeating({ ...next, _id: siteId });
      } catch (error) {
        if ((error as { code?: number }).code === 11000) {
          return null;
        }

        throw error;
      }
    }

    const saved = await collection.findOneAndUpdate(
      { siteId, version: expectedVersion },
      // A plan sent without a hall is in percent: drop any hall left from before,
      // or its tables would be read as metres.
      seating.hall ? { $set: next } : { $set: next, $unset: { hall: "" } },
      { returnDocument: "after" },
    );

    return saved ? toSeating(saved) : null;
  }
}
