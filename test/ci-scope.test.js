"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const { ENGINES, isDocsPath, isDocsOnly, browsersFor, decide } = require("../scripts/ci-scope");

const ROOT = path.join(__dirname, "..");
const SCRIPT = path.join(ROOT, "scripts", "ci-scope.js");
const ALL = ["chromium", "firefox", "webkit"];
const BASE = "a".repeat(40);
const HEAD = "d".repeat(40);

// Fake git and gh. `files` is what the diff reports.
function tools({ files = [], runs = [{ head_sha: BASE }], head = HEAD, fail } = {}) {
  const calls = [];
  return {
    calls,
    git(args) {
      calls.push(args);
      if (fail === args[0] || (fail === "ancestor" && args.includes("--is-ancestor"))) {
        throw Object.assign(new Error("git failed"), { status: 1 });
      }
      if (args[0] === "diff") return files.map((file) => `${file}\0`).join("");
      return args[0] === "rev-parse" ? `${head}\n` : `${BASE}\n`;
    },
    gh(endpoint) {
      calls.push(["gh", endpoint]);
      if (fail === "gh") throw new Error("HTTP 500");
      if (fail === "json") return "<html>";
      return JSON.stringify({ workflow_runs: runs });
    },
  };
}

const push = { GITHUB_EVENT_NAME: "push", GITHUB_REPOSITORY: "owner/repo" };
const pull = { GITHUB_EVENT_NAME: "pull_request", PR_BASE_SHA: "b".repeat(40) };

test("only root .md files and research notes, data and images are docs", () => {
  for (const file of [
    "README.md", "DEPLOY.md", "research/a.json", "research/x/y.md", "research/x/y.txt",
    "research/x/shot.png", "research/x/shot.JPG", "research/x/icon.svg",
  ]) {
    assert.equal(isDocsPath(file), true, file);
  }
  for (const ext of ["js", "cjs", "mjs", "css", "html", "ts", "py", "JS"]) {
    assert.equal(isDocsPath(`research/x/y.${ext}`), false, ext);
  }
  assert.equal(isDocsPath("research/x/no-extension"), false);
  for (const file of [
    "public/x.md", "docs/x.md", "e2e/x.md", "public/app.js", "src/index.js",
    ".github/workflows/ci.yml", "package.json", "wrangler.jsonc", "research",
    "researcher/a.txt", "public/research/a.md", "new-unknown-file", "", undefined,
  ]) {
    assert.equal(isDocsPath(file), false, String(file));
  }
});

test("an empty, missing or mixed file list is not docs only", () => {
  assert.equal(isDocsOnly([]), false);
  assert.equal(isDocsOnly(null), false);
  assert.equal(isDocsOnly(["README.md", "public/app.js"]), false);
  assert.equal(isDocsOnly(["README.md", "research/a.md"]), true);
});

test("engines for each event", () => {
  const docs = ["README.md"];
  const site = ["public/app.js"];
  assert.deepEqual(browsersFor("pull_request", docs), []);
  assert.deepEqual(browsersFor("pull_request", site), ["chromium"]);
  assert.deepEqual(browsersFor("pull_request", null), ["chromium"]);
  assert.deepEqual(browsersFor("push", docs), []);
  assert.deepEqual(browsersFor("push", site), ALL);
  assert.deepEqual(browsersFor("push", null), ALL);
  assert.deepEqual(browsersFor("workflow_dispatch", docs), ALL);
  assert.deepEqual(browsersFor("something_new", docs), ALL);
});

test("dispatch runs all three engines and compares nothing", () => {
  const fake = tools({ files: ["README.md"] });
  assert.deepEqual(decide({ GITHUB_EVENT_NAME: "workflow_dispatch" }, fake).browsers, ALL);
  assert.equal(fake.calls.length, 0);
});

test("a push compares with the last successful push run on main", () => {
  const fake = tools({ files: ["README.md"] });
  assert.deepEqual(decide(push, fake).browsers, []);
  const [, endpoint] = fake.calls.find(([name]) => name === "gh");
  assert.equal(
    endpoint,
    "repos/owner/repo/actions/workflows/ci.yml/runs?branch=main&event=push&status=success&per_page=1"
  );
  const diff = fake.calls.find(([name]) => name === "diff");
  assert.ok(diff.includes("--no-renames") && diff.includes(BASE) && diff.includes("HEAD"));
  assert.deepEqual(decide(push, tools({ files: ["src/index.js"] })).browsers, ALL);
});

test("a push runs everything when the comparison cannot be trusted", () => {
  const docs = ["README.md"];
  const cases = {
    "API call fails": { files: docs, fail: "gh" },
    "API reply is not JSON": { files: docs, fail: "json" },
    "no successful run yet": { files: docs, runs: [] },
    "bad SHA in reply": { files: docs, runs: [{ head_sha: "--output=x" }] },
    "base is not an ancestor": { files: docs, fail: "ancestor" },
    "diff fails": { files: docs, fail: "diff" },
    "diff is empty": { files: [] },
  };
  for (const [name, options] of Object.entries(cases)) {
    assert.deepEqual(decide(push, tools(options)).browsers, ALL, name);
  }
});

test("base is set only for a push with a verified, older commit", () => {
  const files = ["public/app.js"];
  assert.equal(decide(push, tools({ files })).base, BASE);
  assert.equal(decide(push, tools({ files: ["README.md"] })).base, BASE);
  // A re-run of a commit that already succeeded.
  const rerun = decide(push, tools({ head: BASE }));
  assert.equal(rerun.base, "");
  assert.deepEqual(rerun.browsers, ALL);
  for (const options of [{ fail: "gh" }, { fail: "ancestor" }, { fail: "diff" }, { runs: [] }]) {
    assert.equal(decide(push, tools({ files, ...options })).base, "", JSON.stringify(options));
  }
  assert.equal(decide(pull, tools({ files })).base, "");
  assert.equal(decide({ GITHUB_EVENT_NAME: "workflow_dispatch" }, tools({ files })).base, "");
});

test("a lookup retries, but an untrusted comparison cannot release a docs push", () => {
  const fake = tools({ fail: "gh" });
  const blocked = decide(push, fake);
  assert.equal(fake.calls.length, 3);
  assert.deepEqual(blocked.browsers, ALL);
  assert.equal(blocked.release, false);
  for (const fail of ["json", "ancestor", "diff"]) {
    assert.equal(decide(push, tools({ fail })).release, false);
  }
  let attempts = 0;
  const retry = tools({ files: ["public/data.js"] });
  const recovered = decide(push, { ...retry, gh(endpoint) {
    if (++attempts < 3) throw new Error("unavailable");
    return retry.gh(endpoint);
  } });
  assert.equal(recovered.release, true);
  assert.equal(recovered.base, BASE);
  assert.equal(decide(push, tools({ head: BASE })).release, true);
  const { jobs } = workflowJobs();
  assert.match(jobs.scope, /release: \$\{\{ steps.scope.outputs.release \}\}/);
  assert.match(jobs.deploy, /if: needs.scope.outputs.release != 'true'[\s\S]*Re-run all jobs[\s\S]*exit 1[\s\S]*npx wrangler deploy/);
});

test("only explicit main recovery can reset history, and the next push uses its commit", () => {
  const manual = { GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_REF: "refs/heads/main", RECOVER_MAIN: "true" };
  const reset = decide(manual, tools({ fail: "ancestor" }));
  assert.equal(reset.release, true);
  assert.deepEqual(reset.browsers, ALL);
  assert.equal(decide({ ...manual, RECOVER_MAIN: "false" }, tools()).release, false);
  assert.equal(decide({ ...manual, GITHUB_REF: "refs/heads/dev" }, tools()).release, false);
  assert.equal(decide(manual, tools({ fail: "gh" })).release, false);
  const recovery = "c".repeat(40);
  const fake = tools({ files: ["public/data.js"] });
  const result = decide(push, {
    git(args) {
      if (args.includes(BASE)) throw Object.assign(new Error("old history"), { status: 128 });
      return fake.git(args);
    },
    gh(endpoint) {
      return JSON.stringify({ workflow_runs: endpoint.includes("event=push")
        ? [{ head_sha: BASE, run_number: 1 }]
        : [{ head_sha: HEAD, run_number: 3, display_title: "CI on main" },
           { head_sha: recovery, run_number: 2, display_title: "Deploy main after history rewrite" }] });
    },
  });
  assert.equal(result.base, recovery);
  assert.equal(result.release, true);
  assert.deepEqual(result.browsers, ALL);
  const { text, jobs } = workflowJobs();
  assert.match(text, /recover_main:[\s\S]*publish main[\s\S]*default: false/);
  assert.match(jobs.deploy, /github.actor != github.repository_owner[\s\S]*exit 1/);
  assert.match(jobs.deploy, /github.event_name == 'workflow_dispatch' && github.ref == 'refs\/heads\/main' && inputs.recover_main/);
});

test("push and manual runs have separate queues; only PRs cancel active runs", () => {
  const { text } = workflowJobs();
  assert.ok(text.includes("group: ci-${{ github.event_name }}-${{ github.ref }}"));
  assert.ok(text.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' }}"));
  assert.equal(text.match(/concurrency:/g).length, 1);
});

test("deploy shell rejects stale and unknown tips but allows a current rerun", () => {
  const { jobs } = workflowJobs();
  const script = jobs.deploy.slice(jobs.deploy.lastIndexOf("run: |") + 6);
  assert.match(script, /git ls-remote --exit-code origin refs\/heads\/main/);
  const run = (tip, token = "test") => execFileSync("bash", ["-ec", `
    git() { case "$1" in
      rev-parse) echo '${HEAD}' ;;
      ls-remote) ${tip ? `printf '${tip}\\trefs/heads/main\\n'` : "return 1"} ;;
      *) exit 2 ;;
    esac; }
    npx() { echo "called $*"; }
    ${script}`], { env: { CLOUDFLARE_API_TOKEN: token }, encoding: "utf8", stdio: "pipe" });
  assert.match(run(HEAD), /called wrangler deploy/);
  for (const tip of [BASE, null]) {
    assert.throws(() => run(tip), e => e.status === 1 && /tip of main/.test(e.stdout) && !e.stdout.includes("called"));
  }
  assert.throws(() => run(HEAD, ""), e => e.status === 1 && /Restore/.test(e.stdout));
});

test("a pull request compares with the merge base", () => {
  const fake = tools({ files: ["README.md"] });
  assert.deepEqual(decide(pull, fake).browsers, []);
  assert.deepEqual(fake.calls[0], ["merge-base", pull.PR_BASE_SHA, "HEAD"]);
  assert.ok(!fake.calls.some(([name]) => name === "gh"));
  assert.deepEqual(decide(pull, tools({ files: ["public/app.js"] })).browsers, ["chromium"]);
  for (const options of [{ files: [] }, { fail: "merge-base" }, { fail: "diff" }]) {
    assert.deepEqual(decide(pull, tools(options)).browsers, ["chromium"]);
  }
  const noBase = { GITHUB_EVENT_NAME: "pull_request" };
  assert.deepEqual(decide(noBase, tools({ files: ["README.md"] })).browsers, ["chromium"]);
});

test("the CLI, on a real repository, writes the output and counts both sides of a rename", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ci-scope-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith("GIT_")) delete env[key];

  const git = (...args) => execFileSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false",
      "-c", "core.hooksPath=/dev/null", ...args],
    { cwd: dir, env, encoding: "utf8" }
  ).trim();
  const commit = (message) => {
    git("add", "-A");
    git("commit", "-q", "-m", message);
    return git("rev-parse", "HEAD");
  };
  const scope = (base) => {
    const output = path.join(dir, ".git", "output");
    fs.rmSync(output, { force: true });
    execFileSync(process.execPath, [SCRIPT], {
      cwd: dir,
      env: { ...env, GITHUB_EVENT_NAME: "pull_request", PR_BASE_SHA: base, GITHUB_OUTPUT: output },
      stdio: "pipe",
    });
    return fs.readFileSync(output, "utf8");
  };

  git("init", "-q");
  fs.mkdirSync(path.join(dir, "public"));
  fs.mkdirSync(path.join(dir, "research"));
  fs.writeFileSync(path.join(dir, "public", "page.html"), "a page that moves\n");
  const start = commit("start");

  fs.writeFileSync(path.join(dir, "research", "note.md"), "note\n");
  const docs = commit("docs");
  assert.equal(scope(start), "browsers=[]\nbase=\n");

  git("mv", "public/page.html", "research/page.html");
  commit("move a page out of the site");
  assert.equal(scope(docs), 'browsers=["chromium"]\nbase=\n');

  assert.equal(scope("c".repeat(40)), 'browsers=["chromium"]\nbase=\n', "unknown base");
});

test('empty push history needs a successful owner recovery, not a failed lookup', () => {
  const manual = { GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: 'refs/heads/main', RECOVER_MAIN: 'true' };
  assert.equal(decide(push, tools({ runs: [] })).release, false);
  assert.equal(decide(manual, tools({ runs: [] })).release, true);
  for (const runs of [null, {}, [null], [{}]]) assert.equal(decide(manual, tools({ runs })).release, false);
  const result = decide(push, { ...tools(), gh: url => JSON.stringify({ workflow_runs: url.includes('event=push') ? [] :
    [{ head_sha: BASE, display_title: 'Deploy main after history rewrite' }] }) });
  assert.equal(result.release, true);
  assert.equal(result.base, BASE);
});

// Wiring: the workflow is read as text, so no YAML library is needed.
function workflowJobs() {
  const text = fs.readFileSync(path.join(ROOT, ".github", "workflows", "ci.yml"), "utf8")
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");
  const [, body] = text.split(/^jobs:\n/m);
  const jobs = {};
  for (const block of body.split(/^(?=  [\w-]+:\n)/m)) {
    const name = block.match(/^  ([\w-]+):\n/);
    if (name) jobs[name[1]] = block;
  }
  return { text, jobs };
}

test("ci.yml: the scope job feeds the browser matrix", () => {
  const { text, jobs } = workflowJobs();
  assert.match(text, /^  workflow_dispatch:$/m);
  assert.match(jobs.scope, /browsers: \$\{\{ steps\.scope\.outputs\.browsers \}\}/);
  assert.match(jobs.scope, /run: node scripts\/ci-scope\.js$/m);
  assert.match(jobs.scope, /PR_BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);
  assert.match(jobs.scope, /fetch-depth: 0/);
  assert.equal(text.match(/actions: read/g).length, 1);
  assert.match(jobs.scope, /actions: read/);
  assert.doesNotMatch(jobs.scope, /npm (ci|install)/);
  assert.match(jobs.browser, /^    needs: \[?scope\]?$/m);
  assert.match(jobs.browser, /^    if: needs\.scope\.outputs\.browsers != '\[\]'$/m);
  assert.match(jobs.browser, /engine: \$\{\{ fromJSON\(needs\.scope\.outputs\.browsers\) \}\}/);
});

test("ci.yml: the data guard compares a push with the scope job's base", () => {
  const { jobs } = workflowJobs();
  assert.match(jobs.scope, /base: \$\{\{ steps\.scope\.outputs\.base \}\}/);
  assert.match(jobs.test, /^    needs: scope$/m);
  assert.match(jobs.test, /^    if: \$\{\{ !cancelled\(\) \}\}$/m);
  assert.ok(jobs.test.includes(
    "DATA_PROCEDURE_BASELINE: ${{ github.event_name == 'pull_request' && " +
    "github.event.pull_request.base.sha || needs.scope.outputs.base || github.event.before }}\n"
  ));
});

test("ci.yml: deploy needs passing tests and all three engines", () => {
  const { jobs } = workflowJobs();
  const needs = jobs.deploy.match(/^    needs: \[(.*)\]$/m)[1].split(",").map((name) => name.trim());
  assert.deepEqual(needs.sort(), ["browser", "scope", "test"]);
  assert.doesNotMatch(jobs.deploy, /always\(|cancelled\(|failure\(|continue-on-error/);
  assert.doesNotMatch(jobs.test + jobs.browser, /continue-on-error/);
  assert.match(jobs.deploy, /github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/);
  assert.match(jobs.deploy, /needs\.browser\.result == 'success'/);
  assert.deepEqual([...ENGINES], ALL);
  for (const engine of ALL) {
    assert.ok(jobs.deploy.includes(`contains(needs.scope.outputs.browsers, '"${engine}"')`), engine);
  }
});
