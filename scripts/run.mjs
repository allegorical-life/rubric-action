// Runs the published CLI, then exposes the result as step outputs and a job summary.
// Reports only: the step fails on the tier only when `fail-on-tier` is set.
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const env = process.env;
const cli = env.ALLEGORICAL_LIFE_CLI;
if (!cli) fail("ALLEGORICAL_LIFE_CLI is not set; the install step did not run.");

const base = ["score", env.INPUT_FILE || "allegorical-life.json"];
if (env.INPUT_RUBRIC_VERSION) base.push("--rubric-version", env.INPUT_RUBRIC_VERSION);

function run(extra) {
  const r = spawnSync(process.execPath, [cli, ...base, ...extra], { encoding: "utf8" });
  if (r.error) fail(`Could not run the CLI: ${r.error.message}`);
  return r;
}
function fail(message) {
  console.log(`::error::${message.replace(/\r?\n/g, " ")}`);
  process.exit(1);
}
function output(name, value) {
  const text = String(value ?? "");
  if (/[\r\n]/.test(text)) throw new Error(`Output ${name} contains a line break.`);
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `${name}=${text}\n`);
}

const gate = env.INPUT_FAIL_ON_TIER ? ["--fail-on-tier", env.INPUT_FAIL_ON_TIER] : [];
const json = run(["--format", "json", ...gate]);
if (json.status === 2) fail(json.stderr.replace(/^Error: /, "").trim());

const result = JSON.parse(json.stdout);
output("tier", result.tier);
output("tier-name", result.tierName);
output("horizontal", result.totals.horizontal);
output("vertical", result.totals.vertical);
output("depth-label", result.depth?.label ?? "");
output("rubric-version", result.rubricVersion);
output("link", result.link);

const text = run([]);
process.stdout.write(text.stdout);

const markdown = run(["--format", "markdown"]);
if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, markdown.stdout + "\n");

if (json.status === 1) fail(json.stderr.trim());
process.exit(0);
