import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFile(resolve(root, path), "utf8");
const spec = await read("docs/ui-preferences.md");
const coverage = JSON.parse(await read("docs/ui-preferences.coverage.json"));
const clauses = [...spec.matchAll(/\*\*(UI-[A-Z]+-\d{2})\*\* ([^\n]+)/g)];
const ids = clauses.map((match) => match[1]);
assert.ok(ids.length > 0, "No numbered UI clauses");
assert.equal(new Set(ids).size, ids.length, "Duplicate normative clause ID");
assert.equal(
  new Set(coverage.clauses.map((row) => row.id)).size,
  coverage.clauses.length,
  "Duplicate coverage row",
);
assert.deepEqual(
  coverage.clauses.map((row) => row.id),
  ids,
  "Every normative clause needs exactly one ordered coverage row",
);
// Prevent silently adding an unnumbered requirement in the existing list format.
for (const line of spec.split("\n")) {
  if (/^(?:- |\d+\. )/.test(line))
    assert.match(line, /\*\*UI-[A-Z]+-\d{2}\*\*/, "Unnumbered requirement");
}
for (const [key, check] of Object.entries(coverage.checks)) {
  assert.match(check.file, /^(tests|scripts)\/[\w./-]+\.(ts|mjs)$/);
  assert.ok(
    check.anchor && (await read(check.file)).includes(check.anchor),
    `Missing evidence anchor: ${key}`,
  );
  assert.ok(check.surface && check.assertion, `Incomplete check: ${key}`);
  assert.ok(
    coverage.clauses.some((row) => row.checks.includes(key)),
    `Unreferenced evidence: ${key}`,
  );
}
for (const row of coverage.clauses) {
  const text = clauses.find((match) => match[1] === row.id)[2];
  assert.equal(
    row.requirementSha256,
    createHash("sha256").update(text).digest("hex"),
    `Requirement changed; review coverage before updating its digest: ${row.id}`,
  );
  assert.ok(row.remaining?.trim(), `Missing explicit limitations: ${row.id}`);
  assert.equal(
    new Set(row.checks).size,
    row.checks.length,
    `Duplicate evidence: ${row.id}`,
  );
  for (const key of row.checks)
    assert.ok(Object.hasOwn(coverage.checks, key), `Unknown check: ${key}`);
}
if (process.argv.includes("--report")) {
  const lines = [
    "## 条款映射",
    "",
    "| 编号 | 现有证据 | 未完成 / 验收边界 |",
    "| --- | --- | --- |",
  ];
  for (const row of coverage.clauses)
    lines.push(
      `| ${row.id} | ${row.checks.length ? row.checks.map((key) => `[${key}](#${key})`).join("、") : "无自动断言"} | ${row.remaining.replaceAll("|", "\\|")} |`,
    );
  lines.push("", "## 断言入口", "");
  for (const [key, check] of Object.entries(coverage.checks)) {
    lines.push(
      `### ${key}`,
      "",
      `[${check.file}](../${check.file}) · ${check.surface}`,
      "",
      `定位：\`${check.anchor}\`。${check.assertion}。`,
      "",
    );
  }
  console.log(lines.join("\n"));
} else {
  const partial = coverage.clauses.filter((row) => row.checks.length).length;
  console.log(
    JSON.stringify({
      clauses: ids.length,
      partialMappings: partial,
      withoutAutomatedAssertions: ids.length - partial,
      inventory: "passed",
      behavioralResult: "not-executed-by-inventory",
    }),
  );
}
