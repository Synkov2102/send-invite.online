import { ServiceUnavailableException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { MongoDbService } from "./database/mongodb.service";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  it("reports readiness when MongoDB responds", async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: MongoDbService,
          useValue: {
            getDb: jest.fn().mockResolvedValue({ command: jest.fn().mockResolvedValue({ ok: 1 }) }),
          },
        },
      ],
    }).compile();
    const controller = moduleRef.get(HealthController);

    await expect(controller.getHealth()).resolves.toEqual({ status: "ok" });
  });

  it("fails readiness when MongoDB is unavailable", async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: MongoDbService,
          useValue: { getDb: jest.fn().mockRejectedValue(new Error("offline")) },
        },
      ],
    }).compile();
    const controller = moduleRef.get(HealthController);

    await expect(controller.getHealth()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
