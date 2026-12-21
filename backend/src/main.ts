import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { json, urlencoded } from "express";
import { AppModule } from "./app.module";
import { MongoDbService } from "./database/mongodb.service";

/**
 * Nest sits behind nginx + the Next.js BFF, so `req.ip` is the proxy address
 * unless X-Forwarded-For is trusted. Without this the throttler buckets every
 * visitor together and promo events log a useless IP.
 */
function getTrustProxy() {
  const value = process.env.TRUST_PROXY?.trim();

  if (!value) {
    return 1;
  }

  if (value === "false") {
    return false;
  }

  const hops = Number(value);

  return Number.isInteger(hops) && hops >= 0 ? hops : value;
}

function getCorsOrigin() {
  const value = process.env.CORS_ORIGIN ?? process.env.FRONTEND_ORIGIN;

  if (!value) {
    return ["http://localhost:3000"];
  }

  if (value === "*") {
    if (process.env.NODE_ENV === "production") {
      const frontendOrigin = process.env.FRONTEND_ORIGIN;

      return frontendOrigin ? [frontendOrigin] : false;
    }

    return true;
  }

  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

async function bootstrap() {
  const isE2e = process.env.INVITE_E2E === "1";
  if (
    isE2e &&
    (process.env.MONGODB_URI !== "mongodb://127.0.0.1:37117" ||
      process.env.MONGODB_DB !== "invite_e2e" ||
      process.env.S3_ENDPOINT !== "http://127.0.0.1:38333" ||
      process.env.S3_BUCKET !== "invite-e2e" ||
      process.env.ROBOKASSA_TEST_MODE !== "true" ||
      process.env.SMTP_HOST)
  ) {
    throw new Error("E2E requires local test storage, test payments and disabled SMTP.");
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  if (isE2e) {
    try {
      const db = await app.get(MongoDbService).getDb();
      const runId = process.env.E2E_RUN;
      if (!runId || !(await db.collection("runs").findOne({ runId }))) {
        throw new Error("E2E database does not belong to this run.");
      }
    } catch (error) {
      await app.close();
      throw error;
    }
  }
  const bodyLimit = process.env.JSON_BODY_LIMIT ?? "15mb";

  app.set("trust proxy", getTrustProxy());
  app.use(json({ limit: bodyLimit }));
  app.use(urlencoded({ extended: true, limit: bodyLimit }));
  app.enableCors({
    origin: getCorsOrigin(),
  });
  app.setGlobalPrefix("api");

  const port = Number(process.env.PORT ?? 3001);
  if (isE2e) {
    await app.listen(port, "127.0.0.1");
  } else {
    await app.listen(port);
  }
}

void bootstrap();
