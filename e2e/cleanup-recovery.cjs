const assert = require("node:assert/strict");
const { execFileSync, fork } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { existsSync, mkdirSync, rmSync, watchFile, unwatchFile } = require("node:fs");
const { createConnection } = require("node:net");
const { setTimeout: delay } = require("node:timers/promises");
const { MongoClient } = require("mongodb");
const { S3Client, HeadObjectCommand, PutObjectCommand } = require("@aws-sdk/client-s3");
const { run, runPlaywright } = require("./run.cjs");

async function checkResources(env, marker, write) {
  const mongo = new MongoClient(env.MONGODB_URI);
  const storage = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });
  const documents = mongo.db(env.MONGODB_DB).collection("cleanup_probe");
  const object = { Bucket: env.S3_BUCKET, Key: "cleanup-probe/" + marker };
  try {
    if (write) {
      await documents.insertOne({ _id: marker });
      await storage.send(new PutObjectCommand({ ...object, Body: marker }));
      await storage.send(new HeadObjectCommand(object));
    } else {
      assert.equal(await documents.findOne({ _id: marker }), null);
      await assert.rejects(
        storage.send(new HeadObjectCommand(object)),
        (error) => error.$metadata?.httpStatusCode === 404,
      );
    }
  } finally {
    await mongo.close();
    storage.destroy();
  }
}

function containerIds() {
  return execFileSync(
    "docker",
    ["compose", "-p", "send-invite-e2e", "-f", "docker-compose.e2e.yml", "ps", "-aq"],
    { encoding: "utf8" },
  )
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

async function checkRecovery() {
  const marker = randomUUID();
  mkdirSync("tmp", { recursive: true });
  const readyFile = "tmp/e2e-crash-" + marker;
  const child = fork(__filename, ["--dev", "--crash", marker, readyFile], { timeout: 240000 });
  let ready = false;
  const onReady = () => {
    if (!ready && existsSync(readyFile)) ready = child.kill("SIGKILL");
  };
  try {
    await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", (code, signal) => {
        if (ready && signal === "SIGKILL") resolve();
        else reject(new Error(`Cleanup probe did not reach forced stop (${code ?? signal}).`));
      });
      watchFile(readyFile, { interval: 100 }, onReady);
    });
  } finally {
    unwatchFile(readyFile, onReady);
    rmSync(readyFile, { force: true });
  }

  assert.equal(containerIds().length, 2, "The stopped launcher must leave both containers");
  const deadline = Date.now() + 15000;
  for (const [host, port] of [
    ["localhost", 3200],
    ["127.0.0.1", 3101],
  ]) {
    while (
      await new Promise((resolve, reject) => {
        const socket = createConnection({ host, port });
        socket.once("connect", () => {
          socket.destroy();
          resolve(true);
        });
        socket.once("error", (error) => {
          if (error.code === "ECONNREFUSED") resolve(false);
          else reject(error);
        });
      })
    ) {
      assert(Date.now() < deadline, `Server still listening on ${host}:${port} after forced stop`);
      await delay(250);
    }
  }
  await run((env) => checkResources(env, marker, false));
  assert.deepEqual(containerIds(), []);
  console.log(
    "Остановка посреди браузерного теста проверена: серверы остановлены и данные удалены.",
  );
}

if (require.main === module) {
  const task = process.argv.includes("--crash")
    ? run((env) =>
        runPlaywright(
          { ...env, E2E_CRASH_MARKER: process.argv.at(-2), E2E_CRASH_READY: process.argv.at(-1) },
          [
            "--project=desktop",
            "--grep=Cleanup probe",
            "--reporter=list",
            "--output=test-results/cleanup-probe",
          ],
        ),
      )
    : checkRecovery();
  task
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

module.exports = { checkResources };
