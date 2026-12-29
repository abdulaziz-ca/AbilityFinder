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

// WHY NOT github.event.before: a newer push cancels the run in progress. A docs
// push could then cancel (or follow) a failed site push, look docs-only, and
// leave the site change undeployed. Comparing with the last SUCCESSFUL push run
// keeps every change since then in view.
function lastSuccessfulSha(repository, gh) {
  const reply = gh(
    `repos/${repository}/actions/workflows/ci.yml/runs?branch=main&event=push&status=success&per_page=1`
  );
  return JSON.parse(reply).workflow_runs[0]?.head_sha;
}

function findBase(env, { git, gh }) {
  if (env.GITHUB_EVENT_NAME === "pull_request") {
    if (!SHA.test(env.PR_BASE_SHA || "")) throw new Error("no pull request base SHA");
    return git(["merge-base", env.PR_BASE_SHA, "HEAD"]).trim();
  }
  const base = lastSuccessfulSha(env.GITHUB_REPOSITORY, gh);
  if (!SHA.test(base || "")) throw new Error("no successful push run found on main");
  // Throws unless the base is an ancestor of HEAD.
  git(["merge-base", "--is-ancestor", base, "HEAD"]);
  return base;
}

// `base` is set only for a push, and only when it is a verified commit older
// than HEAD. Empty tells the workflow to use github.event.before instead.
function decide(env, tools) {
  const event = env.GITHUB_EVENT_NAME;
  if (event !== "push" && event !== "pull_request") {
    return { browsers: browsersFor(event, null), base: "", reason: `${event || "unknown"} event: no comparison` };
  }
  try {
    const base = findBase(env, tools);
    const files = changedFiles(base, tools.git);
    const kind = isDocsOnly(files) ? "docs only" : "not docs only";
    // A re-run of a successful commit finds itself. The data guard rejects HEAD.
    const usable = event === "push" && base !== tools.git(["rev-parse", "HEAD"]).trim();
    return { browsers: browsersFor(event, files), base: usable ? base : "", reason: `${files.length} file(s) changed since ${base}: ${kind}` };
  } catch (error) {
    const why = String(error.message).split("\n")[0];
    return { browsers: browsersFor(event, null), base: "", reason: `could not compare, so running the tests: ${why}` };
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
  const { browsers, base, reason } = decide(env, {
    git: (args) => run("git", args),
    gh: (path) => run("gh", ["api", path]),
  });
  const output = `browsers=${JSON.stringify(browsers)}\nbase=${base}\n`;
  console.log(reason);
  process.stdout.write(output);
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, output);
}

if (require.main === module) main();

module.exports = { ENGINES, isDocsPath, isDocsOnly, browsersFor, decide };
