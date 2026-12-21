const { spawn, execFileSync } = require("node:child_process");
const { createConnection } = require("node:net");

// The launcher owns this socket, so killing it also notifies each server directly.
const owner = createConnection({ host: "127.0.0.1", port: 3103 });
let server;

owner.once("connect", () => {
  server = spawn(process.execPath, process.argv.slice(2), { stdio: "inherit" });
  server.once("exit", (code) => {
    owner.destroy();
    process.exitCode = code ?? 1;
  });
  server.once("error", (error) => {
    owner.destroy();
    console.error(error);
    process.exitCode = 1;
  });
});
owner.once("error", (error) => {
  console.error(error);
  process.exitCode = 1;
});
owner.once("close", () => {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null) return;
  try {
    if (process.platform === "win32") {
      execFileSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      server.kill("SIGTERM");
    }
  } catch (error) {
    if (error.code !== "ESRCH") console.error(error);
  }
});
