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

      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException({ status: "unavailable" });
    }
  }
}
