const { spawn, execFileSync } = require("node:child_process");
const { join } = require("node:path");

const cli = join(require.resolve("playwright/package.json"), "..", "cli.js");
const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], { stdio: "inherit" });

process.once("disconnect", () => {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === "win32") {
    // Node's kill() on Windows terminates only the CLI, leaving its servers behind.
    try {
      execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } catch (error) {
      console.error("Could not stop the Playwright process tree", error.message);
    }
  } else {
    child.kill("SIGINT");
  }
});

child.once("error", (error) => {
  console.error(error);
  process.exit(1);
});
child.once("exit", (code) => process.exit(code ?? 1));
