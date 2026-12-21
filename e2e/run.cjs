const { fork, execFileSync } = require("node:child_process");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { readFileSync, existsSync } = require("node:fs");
const { parse } = require("dotenv");
const { MongoClient } = require("mongodb");
const { S3Client, CreateBucketCommand, PutObjectCommand } = require("@aws-sdk/client-s3");

const integration = process.argv.includes("--integration");
const dev = process.argv.includes("--dev");
const backend = "http://127.0.0.1:3101";
const runId = randomUUID();
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) =>
    /^(path|systemroot|windir|comspec|pathext|temp|tmp|home|userprofile|localappdata|appdata|programfiles.*|playwright_browsers_path|ci|number_of_processors)$/i.test(
      key,
    ),
  ),
);
Object.assign(env, {
  INVITE_E2E: "1",
  E2E_RUN: runId,
  E2E_MODE: integration ? "integration" : dev ? "dev" : "auto",
  NEXT_TELEMETRY_DISABLED: "1",
  FRONTEND_ORIGIN: dev ? "http://localhost:3200" : "http://localhost:3100",
  NEXT_PUBLIC_API_URL: backend,
  BACKEND_API_URL: backend,
  MONGODB_URI: "mongodb://127.0.0.1:37117",
  MONGODB_DB: "invite_e2e",
  S3_BUCKET: "invite-e2e",
  S3_ENDPOINT: "http://127.0.0.1:38333",
  S3_FORCE_PATH_STYLE: "true",
  S3_REGION: "us-east-1",
  S3_ACCESS_KEY_ID: "e2e",
  S3_SECRET_ACCESS_KEY: "local-only",
  ROBOKASSA_TEST_MODE: "true",
  ROBOKASSA_MERCHANT_LOGIN: "e2e",
  ROBOKASSA_TEST_PASSWORD1: randomUUID(),
  ROBOKASSA_TEST_PASSWORD2: randomUUID(),
  ROBOKASSA_HASH_ALGORITHM: "md5",
  YANDEX_CLIENT_ID: "e2e",
});

function compose(...args) {
  execFileSync(
    "docker",
    ["compose", "-p", "send-invite-e2e", "-f", "docker-compose.e2e.yml", ...args],
    { stdio: "inherit" },
  );
}

async function seed() {
  const mongo = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
  const storage = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
    maxAttempts: 10,
  });
  try {
    const db = mongo.db(env.MONGODB_DB);
    await db.collection("runs").insertOne({ runId });
    if (integration) {
      // Preserve a separate range for each integration run, even with disposable Mongo.
      await db
        .collection("counters")
        .insertOne({ _id: "robokassa_invoice", sequence: Math.floor(Date.now() / 1000) });
    }
    const Bucket = env.S3_BUCKET;
    const deadline = Date.now() + 90000;
    while (
      !(await fetch(env.S3_ENDPOINT, { signal: AbortSignal.timeout(3000) })
        .then((r) => r.ok)
        .catch(() => false))
    ) {
      if (Date.now() > deadline) throw Error("S3 did not start");
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    await storage.send(new CreateBucketCommand({ Bucket }));
    // MPEG-1 Layer III silent frames, 128 kbps, 44.1 kHz.
    const frame = Buffer.alloc(417);
    frame.set([0xff, 0xfb, 0x90, 0x64]);
    for (const id of ["wedding-the-mountain-522480", "invitation-wedding-leberch-375839"]) {
      await storage.send(
        new PutObjectCommand({
          Bucket,
          Key: "catalog-music/" + id + ".mp3",
          ContentType: "audio/mpeg",
          Body: Buffer.concat(Array(240).fill(frame)),
        }),
      );
    }
  } finally {
    await mongo.close();
    storage.destroy();
  }
}

async function run(runSuite = runPlaywright) {
  if (dev && integration) throw Error("Выберите один режим E2E.");
  if (integration) {
    const readEnv = (file) => (existsSync(file) ? parse(readFileSync(file)) : {});
    const api = readEnv(".env.backend.local");
    const web = readEnv(".env.frontend.local");
    const overrides = readEnv(".env.e2e");
    if (
      !overrides.YANDEX_CLIENT_ID &&
      web.YANDEX_CLIENT_ID &&
      api.YANDEX_CLIENT_ID &&
      web.YANDEX_CLIENT_ID !== api.YANDEX_CLIENT_ID
    ) {
      throw Error("YANDEX_CLIENT_ID во frontend и backend не совпадает.");
    }
    // Only the local callback port can change. Never inherit dev service URLs or live passwords.
    const callback =
      overrides.YANDEX_REDIRECT_URI ||
      web.YANDEX_REDIRECT_URI ||
      env.FRONTEND_ORIGIN + "/api/auth/yandex/callback";
    const url = new URL(callback);
    if (
      !/^http:\/\/localhost:\d+$/.test(url.origin) ||
      callback !== url.origin + "/api/auth/yandex/callback"
    ) {
      throw Error(
        "Для E2E нужен YANDEX_REDIRECT_URI вида http://localhost:3000/api/auth/yandex/callback",
      );
    }
    env.FRONTEND_ORIGIN = url.origin;
    env.YANDEX_REDIRECT_URI = callback;
    for (const key of [
      "YANDEX_CLIENT_ID",
      "YANDEX_CLIENT_SECRET",
      "ROBOKASSA_MERCHANT_LOGIN",
      "ROBOKASSA_TEST_PASSWORD1",
      "ROBOKASSA_TEST_PASSWORD2",
    ]) {
      const value = overrides[key] || api[key] || (key === "YANDEX_CLIENT_ID" && web[key]);
      if (!value) throw Error("Не задан " + key + " в dev-окружении или .env.e2e");
      env[key] = value;
    }
    env.ROBOKASSA_HASH_ALGORITHM =
      overrides.ROBOKASSA_HASH_ALGORITHM || api.ROBOKASSA_HASH_ALGORITHM || "md5";
    if (overrides.E2E_RECEIPT_EMAIL) env.E2E_RECEIPT_EMAIL = overrides.E2E_RECEIPT_EMAIL;
  }
  const connections = new Set();
  const lock = require("node:net").createServer((socket) => {
    connections.add(socket);
    socket.once("close", () => connections.delete(socket));
    socket.on("error", () => socket.destroy());
  });
  await new Promise((resolve, reject) =>
    lock.once("error", reject).listen(3103, "127.0.0.1", resolve),
  );
  lock.unref();
  try {
    // Recover the disposable stack even if the previous launcher was killed.
    compose("down", "-v");
    execFileSync(process.execPath, [process.env.npm_execpath, "run", "build:backend"], {
      stdio: "inherit",
    });
    compose("up", "-d");
    await seed();
    return await runSuite(env);
  } finally {
    try {
      compose("down", "-v");
    } finally {
      lock.close();
      for (const socket of connections) socket.destroy();
    }
  }
}

async function runPlaywright(
  env,
  args = process.argv.slice(2).filter((arg) => arg !== "--integration" && arg !== "--dev"),
) {
  const child = fork(
    path.join(__dirname, "playwright-process.cjs"),
    ["test", "-c", "e2e/playwright.config.cjs", ...args],
    {
      env,
      stdio: "inherit",
    },
  );
  const stop = () => {
    if (child.connected) child.disconnect();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    return await new Promise((resolve, reject) =>
      child.once("error", reject).once("exit", (code) => resolve(code ?? 1)),
    );
  } finally {
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
  }
}

if (require.main === module) {
  run()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

module.exports = { run, runPlaywright };
