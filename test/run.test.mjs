import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const script = resolve("scripts/run.mjs");
const cli = process.env.ALLEGORICAL_LIFE_CLI;

function run(inputs) {
  const dir = mkdtempSync(join(tmpdir(), "al-action-"));
  const out = join(dir, "output");
  const summary = join(dir, "summary");
  writeFileSync(out, "");
  writeFileSync(summary, "");
  const r = spawnSync(process.execPath, [script], {
    encoding: "utf8",
    env: { ...process.env, ALLEGORICAL_LIFE_CLI: cli, GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: summary, ...inputs },
  });
  const outputs = Object.fromEntries(
    readFileSync(out, "utf8").split("\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
  return { ...r, outputs, summary: readFileSync(summary, "utf8") };
}

test("the CLI path is provided", () => assert.ok(cli, "set ALLEGORICAL_LIFE_CLI to the CLI's dist/cli.js"));

test("reports a tier 2 file and succeeds", () => {
  const r = run({ INPUT_FILE: "examples/ok.json" });
  assert.equal(r.status, 0);
  assert.equal(r.outputs.tier, "2");
  assert.equal(r.outputs.horizontal, "4");
  assert.equal(r.outputs["depth-label"], "unverified");
  assert.equal(r.outputs["rubric-version"], "1.3.1");
  assert.match(r.outputs.link, /^https:\/\/allegoricallife\.org\/rubric\?/);
  assert.match(r.summary, /Audit Snapshot/);
  assert.match(r.summary, /unvalidated/i);
});

test("reports Tier 4 without failing by default", () => {
  const r = run({ INPUT_FILE: "examples/high-risk.json" });
  assert.equal(r.status, 0);
  assert.equal(r.outputs.tier, "4");
  assert.equal(r.outputs["depth-label"], "feral");
});

test("fails only when fail-on-tier is met", () => {
  const hit = run({ INPUT_FILE: "examples/high-risk.json", INPUT_FAIL_ON_TIER: "3A" });
  assert.equal(hit.status, 1);
  assert.match(hit.stdout, /::error::/);
  assert.equal(hit.outputs.tier, "4"); // outputs are still written
  assert.equal(run({ INPUT_FILE: "examples/ok.json", INPUT_FAIL_ON_TIER: "3A" }).status, 0);
});

test("a v1.2 override is labeled v1.2", () => {
  const r = run({ INPUT_FILE: "examples/ok.json", INPUT_RUBRIC_VERSION: "1.2" });
  assert.equal(r.status, 1); // the file has a depth block, which 1.2 does not have
  assert.match(r.stdout, /not part of rubric 1\.2/);
});

test("a missing file is an error annotation", () => {
  const r = run({ INPUT_FILE: "examples/nope.json" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /::error::Cannot find/);
});
