#!/usr/bin/env node
"use strict";

// Decides which browser engines .github/workflows/ci.yml runs, and which
// commit the data guard compares a push with.
// Rule of thumb: if anything is unclear, run the tests.
// Node built-ins only: the scope job does not run `npm install`.

const fs = require("node:fs");
const { execFileSync } = require("node:child_process");

const ENGINES = Object.freeze(["chromium", "firefox", "webkit"]);
const SHA = /^[0-9a-f]{40}$/;

// An allowlist: .md files at the repository root, and under research/ only
// notes, data and images. Tests load code from research/, so code there is not docs.
const RESEARCH_DOCS = /^research\/.+\.(md|json|txt|png|jpe?g|gif|webp|svg|avif)$/i;

function isDocsPath(file) {
  return typeof file === "string" && (RESEARCH_DOCS.test(file) || /^[^/]+\.md$/.test(file));
}

// An empty or missing list is not docs-only.
function isDocsOnly(files) {
  return Array.isArray(files) && files.length > 0 && files.every(isDocsPath);
}

// `files` is null when the changed files could not be worked out.
function browsersFor(event, files) {
  if (event !== "push" && event !== "pull_request") return [...ENGINES];
  if (isDocsOnly(files)) return [];
  return event === "pull_request" ? ["chromium"] : [...ENGINES];
}

// --no-renames lists a rename as a delete plus an add, so both paths count.
function changedFiles(base, git) {
  return git(["diff", "--name-only", "--no-renames", "-z", base, "HEAD", "--"])
    .split("\0")
    .filter(Boolean);
}

// A failed push must stay in the comparison even after a docs push.
function successfulRun(repository, { gh, wait }, recovery = false) {
  const event = recovery ? "workflow_dispatch" : "push";
  const path = `repos/${repository}/actions/workflows/ci.yml/runs?branch=main&event=${event}&status=success&per_page=${recovery ? 100 : 1}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const runs = JSON.parse(gh(path)).workflow_runs;
      if (!Array.isArray(runs) || runs.some(r => typeof r?.head_sha !== "string" || !SHA.test(r.head_sha))) {
        throw new Error(`invalid ${event} run list`);
      }
      if (!runs.length) return null; // Verified empty history, not a failed lookup.
      return recovery ? runs.find(r => r.display_title === "Deploy main after history rewrite") || null : runs[0];
    } catch (error) {
      if (attempt === 3) throw error;
      wait?.(attempt);
    }
  }
}

function findBase(env, tools) {
  const { git } = tools;
  if (env.GITHUB_EVENT_NAME === "pull_request") {
    if (!SHA.test(env.PR_BASE_SHA || "")) throw new Error("no pull request base SHA");
    return git(["merge-base", env.PR_BASE_SHA, "HEAD"]).trim();
  }
  const ancestor = sha => {
    try {
      git(["merge-base", "--is-ancestor", sha, "HEAD"]);
      return true;
    } catch (error) {
      // Git returns 1 for unrelated history, 128 for a commit missing after a rewrite.
      if (error.status !== 1 && error.status !== 128) throw error;
      return false;
    }
  };
  const push = successfulRun(env.GITHUB_REPOSITORY, tools);
  if (push && ancestor(push.head_sha)) return push.head_sha;
  // Bridge rewritten or empty history only via a successful explicit recovery.
  const recovery = successfulRun(env.GITHUB_REPOSITORY, tools, true);
  if (recovery && (!push || recovery.run_number > push.run_number) && ancestor(recovery.head_sha)) return recovery.head_sha;
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch") return null; // Explicit reset: guard checks HEAD's parent.
  throw new Error("last successful push is not a verified ancestor of HEAD");
}

// Keep release permission separate from the test baseline. A verified rerun
// can use the event baseline; a failed lookup can never authorize a release.
function decide(env, tools) {
  const event = env.GITHUB_EVENT_NAME;
  const recovery = event === "workflow_dispatch" && env.RECOVER_MAIN === "true" && env.GITHUB_REF === "refs/heads/main";
  const release = event === "push" || recovery;
  if (!release && event !== "pull_request") {
    return { browsers: browsersFor(event, null), base: "", release, reason: `${event || "unknown"} event: no comparison` };
  }
  try {
    const base = findBase(env, tools);
    if (!base) return { browsers: [...ENGINES], base: "", release, reason: "Manual recovery: checking HEAD against its parent before deployment." };
    const files = changedFiles(base, tools.git);
    const kind = isDocsOnly(files) ? "docs only" : "not docs only";
    // A re-run of a successful commit finds itself. The data guard rejects HEAD.
    const usable = release && base !== tools.git(["rev-parse", "HEAD"]).trim();
    return { browsers: browsersFor(event, files), base: usable ? base : "", release, reason: `${files.length} file(s) changed since ${base}: ${kind}` };
  } catch (error) {
    const why = String(error.message).split("\n")[0];
    return { browsers: browsersFor(event, null), base: "", release: false, reason: `could not compare, so running the tests: ${why}` };
  }
}

function run(command, args) {
  return execFileSync(command, args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 60_000,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function main(env = process.env) {
  const { browsers, base, reason, release } = decide(env, {
    git: (args) => run("git", args),
    gh: (path) => run("gh", ["api", path]),
    wait: seconds => run("sleep", [String(seconds)]),
  });
  let output = `browsers=${JSON.stringify(browsers)}\nbase=${base}\n`;
  if (env.GITHUB_EVENT_NAME === "push" || env.RECOVER_MAIN === "true") {
    output += `release=${release}\n`;
    if (!release) console.log("::warning::Deploy blocked. Re-run all jobs on current main. After a history rewrite, run CI manually on main and select the recovery deploy.");
  }
  console.log(reason);
  process.stdout.write(output);
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, output);
}

if (require.main === module) main();

module.exports = { ENGINES, isDocsPath, isDocsOnly, browsersFor, decide };
