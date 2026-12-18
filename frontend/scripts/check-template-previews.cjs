const { execFileSync } = require("node:child_process");
const { statSync } = require("node:fs");
const { inviteTemplateCatalog } = require("../../packages/shared/src/invite-template-catalog.ts");

// В pre-push проверяем дерево отправляемого коммита, включая регистр имён.
const revision = process.argv[2];
const root = "frontend/public/images/templates";
const files = revision
  ? new Set(
      execFileSync("git", ["ls-tree", "-rl", revision, "--", root], { encoding: "utf8" })
        .split("\n")
        .filter((line) => / blob \w+ +[1-9]\d*\t/.test(line))
        .map((line) => line.split("\t")[1]),
    )
  : null;

const expected = [];
for (const template of inviteTemplateCatalog) {
  if (!template.editorReady) continue;
  expected.push("frontend/public" + template.screenshot.split("?")[0]);
  for (const id of template.recommendedPaletteIds) {
    expected.push(`${root}/${template.id}/${id}.webp`);
  }
}

const missing = expected.filter((file) => {
  if (files) return !files.has(file);
  const stat = statSync(file, { throwIfNoEntry: false });
  return !stat?.isFile() || !stat.size;
});

if (missing.length) {
  console.error(`Отсутствуют или пусты превью (${missing.length} из ${expected.length}):`);
  console.error(missing.join("\n"));
  console.error("При запущенном frontend выполните node frontend/scripts/capture-template-screenshots.mjs --missing-only");
  console.error("Добавьте превью в коммит перед отправкой.");
  process.exitCode = 1;
} else {
  console.log(`Все превью шаблонов на месте (${expected.length}).`);
}
