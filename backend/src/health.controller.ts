import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { MongoDbService } from "./database/mongodb.service";

@Controller("health")
export class HealthController {
  constructor(private readonly mongoDb: MongoDbService) {}

  @SkipThrottle()
  @Get()
  async getHealth() {
    try {
      const db = await this.mongoDb.getDb();
      await db.command({ ping: 1 });

      if (process.env.INVITE_E2E === "1") {
        const runId = process.env.E2E_RUN;
        if (!runId || !(await db.collection("runs").findOne({ runId }))) {
          throw new ServiceUnavailableException();
        }
        return { status: "ok", runId };
      }

      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException({ status: "unavailable" });
    }
  }
}
