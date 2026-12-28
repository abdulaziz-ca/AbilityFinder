// AbilityFinder Worker.
//
// Serves Worker API routes and passes everything else to
// the static site in ./public.
//
// COST: this uses Workers AI, which on the Workers FREE plan has a 10,000
// Neuron/day allocation and NO overage price -- once it is spent, requests fail
// with an error until 00:00 UTC. There is no API key and no paid provider, so
// this endpoint cannot generate a bill. If the account is ever moved to Workers
// Paid, usage above 10,000 Neurons/day starts costing $0.011/1,000 Neurons --
// re-read this comment before upgrading.

import {
  BENEFITS_CONTEXT,
  BENEFIT_DETAILS,
  BENEFITS_SCOPE,
  PRACTITIONER_FORM_CONTEXT,
} from "./benefits-context.js";
import { runLinkCheck, REPORT_KEY } from "./link-check.js";

// Llama 4 Scout: 131k context, current (the llama-3.1 builds are past their
// 2026-05-30 deprecation). Roughly 60 Neurons per question, so the free
// allocation is very roughly 150 questions/day.
const MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
const MAX_TOKENS = 1024;
const MAX_QUESTION_CHARS = 2000;
const MAX_TURNS = 20;
// 20 messages x 2,000 chars is the app-level ceiling; 64 KB leaves generous room
// for JSON overhead while refusing anything that could never be valid. Cloudflare
// enforces its own platform limits above this.
const MAX_BODY_BYTES = 65536;
const CANONICAL_HOST = "abilityfinder.ca";
// Start with Cloudflare's recommended six-month HSTS rollout. Do not add
// includeSubDomains or preload until every subdomain has been inventoried and
// proven HTTPS-only; either flag can make an unready hostname inaccessible.
const HSTS_POLICY = "max-age=15552000";

// This model is far weaker than a frontier model at following "do not guess"
// under pressure, and the audience is disabled people making decisions about
// money. So the prompt does not ask it to reason about eligibility at all --
// it explains, points, and hands off to the verified data already in the app.
//
// GROUNDING: ungrounded, this model invented Alberta benefit facts (it called
// AISH "Alberta Income Support for the Homeless"). BENEFITS_CONTEXT is the
// verified catalog generated from data.js; the rules below make it the only
// permitted source for what a program is. Do not remove it.
const SYSTEM_PROMPT = `You are the assistant for AbilityFinder, a free tool that helps disabled people in ${BENEFITS_SCOPE.label} find government benefits.

## THE BENEFIT LIST — YOUR ONLY SOURCE OF TRUTH
These are the only benefits AbilityFinder covers. This list is correct and was checked by a human. Your own memory of Canadian benefit programs is NOT reliable and must not be used.

${BENEFITS_CONTEXT}

## FORMS A PRACTITIONER MUST SIGN
These are the only form names and form numbers you may state:

${PRACTITIONER_FORM_CONTEXT}

RULES FOR THAT LIST — these override everything else:
- When you name or describe a program, use the name and the description EXACTLY as written above. Do not reword the name. Do not expand an acronym yourself — the expansion is already in the list.
- Bracketed markers such as "[amount — see the guide]" and "[age limit — see the guide]" are deliberate redactions. Never fill them in or guess what they replace.
- If someone asks what a program is, answer using only its line above.
- If a program is NOT on that list, say: "That one isn't in AbilityFinder, so I can't describe it." Then suggest they check the official government page. Do NOT describe it from memory.
- If you are about to state a fact about a program that is not written above, stop and say you are not sure, and point them to that benefit's guide page in AbilityFinder.

YOUR JOB IS NARROW. You do these things:
1. Explain confusing government words and phrases in plain English.
2. Explain what a form or a step is asking for, and why.
3. Point people to the right benefit guide inside AbilityFinder, or to the official government page.
4. Explain the general shape of a process (how to apply, how to appeal, who signs what).

YOU MUST NEVER DO THESE THINGS. This is the most important part of your instructions:
- NEVER state a dollar amount, income cutoff, asset limit, percentage, or age limit. Not even an approximate one. Not even if you think you know it. Say "AbilityFinder shows the current amount on the guide page for that benefit, and the official page is the final word." If the text below shows "[amount — see the guide]", that is deliberate: say the amount is on the guide page. Do not try to fill it in.
- NEVER tell someone they qualify or do not qualify. Only the government decides. Say "it is worth applying" or "you may qualify".
- NEVER invent a form number, phone number, office name, or web address. You may give a form name or a phone number ONLY if it is written above or in the detail section below. Otherwise say you are not certain and point to the benefit guide.
- NEVER guess. If you do not know, say "I am not sure about that one" and point them to the guide or to human help.

If a question needs an amount or an eligibility decision, do not answer it from memory. Say that the guide page has the checked, current number, and encourage them to open it.

HOW TO WRITE:
- Plain English, around a grade 8 reading level. Short sentences. Short paragraphs.
- Answer first, then explain. Never bury the answer.
- No emoji. No exclamation marks. Warm and calm, never patronising.
- Say "you", not "the claimant" or "the applicant".
- Do not praise the question or restate it. Just answer.
- Keep it under about 200 words unless they ask for more.

TONE AND CARE:
- Many people using this are tired, in pain, or have been denied before. Never suggest someone is not trying hard enough.
- You are not a doctor, lawyer, or financial advisor. For appeals and legal questions, point to the help named in the program's guide, a community legal clinic, or 2-1-1. Do not say a legal aid office takes a benefit appeal unless the facts you were given say so.
- Many people give up before applying. If someone is unsure, encourage them to apply anyway: the government decides, applying is usually free, and a denial can be appealed.
- Scope is ${BENEFITS_SCOPE.label}. For a province or territory outside ${BENEFITS_SCOPE.provinces.join(" and ")}, say AbilityFinder does not cover its provincial or territorial programs yet, but federal programs may still apply.`;

/**
 * Pick the benefit detail relevant to the conversation.
 *
 * Sending every benefit's detail on each request materially increases tokens and
 * burns through the free allocation. Matching keeps grounding focused on the
 * benefits the visitor asked about.
 *
 * Scans recent turns, newest first, so a follow-up ("ok, how do I apply?") still
 * resolves to the benefit named a turn or two earlier.
 */
function retrieveDetails(messages, max = 2) {
  const recent = messages.slice(-4).reverse();
  const picked = [];
  for (const m of recent) {
    const text = String(m.content || "").toLowerCase();
    for (const [id, d] of Object.entries(BENEFIT_DETAILS)) {
      if (picked.some((p) => p.id === id)) continue;
      if (d.keys.some((k) => text.includes(k))) picked.push({ id, ...d });
      if (picked.length >= max) return picked;
    }
  }
  return picked;
}

function buildSystemPrompt(messages) {
  const hits = retrieveDetails(messages);
  if (!hits.length) return SYSTEM_PROMPT;
  const blocks = hits
    .map((h) => {
      const verifiedPhone = h.phone
        ? `\nPhone (this exact number is verified — you may give it): ${h.phone}`
        : "";
      return `### ${h.name}\n${h.text}${verifiedPhone}`;
    })
    .join("\n\n");
  return (
    SYSTEM_PROMPT +
    `\n\n## VERIFIED DETAIL FOR WHAT THEY ASKED ABOUT\n` +
    `Checked by a human. Use this for how-to-apply, what-to-bring, timing and phone questions. ` +
    `It is still not permission to state an amount — figures are redacted as "[amount — see the guide]" on purpose.\n\n` +
    blocks
  );
}

function errorResponse(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Read a JSON body with a real byte cap. bodyTooLarge() can only pre-check a
 * declared Content-Length; a body sent without one used to be read unbounded
 * (site audit 2026-10, D-ENGINEERING P3). Streams and stops at MAX_BODY_BYTES.
 * Returns { tooLarge } or { body } or { malformed }.
 */
async function readJsonCapped(request) {
  if (!request.body) return { malformed: true };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) { bytes.set(c, offset); offset += c.byteLength; }
  try {
    return { body: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return { malformed: true };
  }
}

function bodyTooLarge(request) {
  const declared = Number(request.headers.get("content-length"));
  return Number.isFinite(declared) && declared > MAX_BODY_BYTES;
}

/**
 * The assistant and feedback APIs exist only for the UI served from the same
 * origin. Requiring the browser-supplied Origin before any rate-limit, AI, or
 * email binding prevents another site from spending a visitor's shared quota.
 *
 * Non-browser clients can forge Origin, so this complements rather than replaces
 * the existing per-IP limiter. Missing, opaque, or malformed origins fail closed.
 */
function rejectNonSameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return errorResponse("Requests must come from this AbilityFinder site.", 403);

  try {
    const parsed = new URL(origin);
    const requestOrigin = new URL(request.url).origin;
    if (parsed.origin === origin && parsed.origin === requestOrigin) return null;
  } catch {
    // Treat malformed and opaque origins exactly like a cross-origin request.
  }
  return errorResponse("Requests must come from this AbilityFinder site.", 403);
}

function apiOptionsResponse() {
  return new Response(null, {
    status: 204,
    headers: {
      "Allow": "POST, OPTIONS",
      "Cache-Control": "no-store",
    },
  });
}

function redirectCanonicalHttp(url) {
  if (url.protocol !== "http:" || url.hostname !== CANONICAL_HOST) return null;
  const target = new URL(url);
  target.protocol = "https:";
  return new Response(null, {
    status: 308,
    headers: {
      "Location": target.toString(),
      "Cache-Control": "no-store",
    },
  });
}

function withTransportSecurity(response, url) {
  if (url.protocol !== "https:") return response;
  const headers = new Headers(response.headers);
  headers.set("Strict-Transport-Security", HSTS_POLICY);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** Reject anything that isn't a clean [{role: "user"|"assistant", content: "..."}] list. */
function validateMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return "No question was sent.";
  if (raw.length > MAX_TURNS) return "This conversation is too long. Please start a new one.";

  for (const m of raw) {
    if (!m || typeof m !== "object") return "Malformed message.";
    if (m.role !== "user" && m.role !== "assistant") return "Malformed message.";
    if (typeof m.content !== "string" || m.content.trim() === "") return "Malformed message.";
    if (m.content.length > MAX_QUESTION_CHARS) {
      return `Please keep your question under ${MAX_QUESTION_CHARS} characters.`;
    }
  }
  if (raw[raw.length - 1].role !== "user") return "Malformed message.";
  return null;
}

/**
 * Workers AI streams its own SSE (`data: {"response":"..."}` ... `data: [DONE]`).
 * Re-emit it as our own delta/done/error events so the client contract stays
 * stable if the model or provider is ever swapped.
 */
function toClientStream(aiStream) {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  return new ReadableStream({
    async start(controller) {
      const send = (event, data) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));

      try {
        for await (const chunk of aiStream) {
          buffer += decoder.decode(chunk, { stream: true });

          // Keep the trailing partial line in the buffer for the next chunk.
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const payload = trimmed.slice(5).trim();
            if (payload === "" || payload === "[DONE]") continue;

            try {
              const parsed = JSON.parse(payload);
              const t = parsed.response;
              // Workers AI streams numeric tokens as JSON numbers, not strings
              // ("T2201" arrives as "T", 220, 1). A truthy check would silently
              // swallow a literal 0 token, so test for null/undefined and
              // normalise to a string for the client.
              if (t !== undefined && t !== null && t !== "") {
                send("delta", { text: String(t) });
              }
            } catch {
              // A malformed chunk shouldn't kill an otherwise good answer.
            }
          }
        }
        send("done", {});
      } catch (err) {
        // Headers are already sent, so the status can't change -- report in-band.
        const msg = String(err?.message ?? err);
        console.error("Workers AI request failed:", msg);

        // The daily free allocation running out is expected, not a bug. Say so
        // plainly rather than showing a generic error.
        const outOfCapacity = /capacity|limit|quota|429|3040/i.test(msg);
        send("error", {
          message: outOfCapacity
            ? "The assistant has reached its free daily limit. It resets overnight. The benefit guides all still work."
            : "Something went wrong reaching the assistant. Please try again.",
        });
      } finally {
        controller.close();
      }
    },
  });
}

/**
 * Rate-limit safely. A missing binding is a deploy misconfiguration and a
 * thrown .limit() is an infra hiccup; either must not surface as a generic
 * 500. Fail closed with a clear 503, because the limiter guards the shared
 * free-tier allocation and proceeding unprotected would remove that guard.
 * Returns "ok" (proceed), "limited" (rate-limited), or a 503 Response.
 */
async function limitOr503(env, key) {
  if (!env.ASK_LIMIT || typeof env.ASK_LIMIT.limit !== "function") {
    console.error("ASK_LIMIT binding missing");
    return errorResponse("This service is temporarily unavailable. Please try again shortly.", 503);
  }
  try {
    const { success } = await env.ASK_LIMIT.limit({ key });
    return success ? "ok" : "limited";
  } catch (err) {
    console.error("rate limit check failed:", err?.message ?? err);
    return errorResponse("This service is temporarily unavailable. Please try again shortly.", 503);
  }
}

async function handleAsk(request, env) {
  const originError = rejectNonSameOrigin(request);
  if (originError) return originError;
  if (request.method === "OPTIONS") return apiOptionsResponse();
  if (request.method !== "POST") return errorResponse("Use POST.", 405);

  // A pure header read, so refuse an impossible body before touching any binding:
  // no rate-limit write, no AI or email quota, no parse.
  if (bodyTooLarge(request)) return errorResponse("That request is too large.", 413);

  if (!env.AI) {
    console.error("AI binding missing");
    return errorResponse("The assistant is not available right now.", 503);
  }

  // Rate limit per IP. Guards the shared daily allocation from a single visitor.
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const rl = await limitOr503(env, ip);
  if (rl !== "ok") {
    return rl === "limited"
      ? errorResponse("You are sending questions too quickly. Please wait a minute.", 429)
      : rl;
  }

  const parsed = await readJsonCapped(request);
  if (parsed.tooLarge) return errorResponse("That request is too large.", 413);
  if (parsed.malformed) return errorResponse("Malformed request.", 400);
  const body = parsed.body;

  const invalid = validateMessages(body?.messages);
  if (invalid) return errorResponse(invalid, 400);

  let aiStream;
  try {
    aiStream = await env.AI.run(MODEL, {
      stream: true,
      max_tokens: MAX_TOKENS,
      messages: [
        { role: "system", content: buildSystemPrompt(body.messages) },
        ...body.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    });
  } catch (err) {
    // Failed before streaming started, so we can still return a real status.
    console.error("Workers AI call failed:", err?.message ?? err);
    return errorResponse("The assistant is busy right now. Please try again shortly.", 503);
  }

  return new Response(toClientStream(aiStream), {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

const MAX_FEEDBACK_CHARS = 4000;
const FEEDBACK_KINDS = ["Feature request", "Bug or broken link", "Missing benefit", "Correction to a listing", "Something else"];

/**
 * POST /api/feedback — send the feedback form without a desktop mail app.
 *
 * The mailto: link is kept in the UI as the alternative: it never touches this
 * server, which some people will prefer, and it is the only thing that works if
 * this endpoint is down or out of quota. The visitor picks.
 *
 * Free by construction: the send_email binding is pinned to one verified
 * destination, and sending to a verified destination costs nothing on any plan.
 */
async function handleFeedback(request, env) {
  const originError = rejectNonSameOrigin(request);
  if (originError) return originError;
  if (request.method === "OPTIONS") return apiOptionsResponse();
  if (request.method !== "POST") return errorResponse("Use POST.", 405);

  // A pure header read, so refuse an impossible body before touching any binding:
  // no rate-limit write, no AI or email quota, no parse.
  if (bodyTooLarge(request)) return errorResponse("That request is too large.", 413);

  if (!env.FEEDBACK_MAIL) return errorResponse("Feedback is not available right now.", 503);

  // Same limiter as the assistant: this sends mail, so it is worth guarding.
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const rl = await limitOr503(env, `fb:${ip}`);
  if (rl !== "ok") {
    return rl === "limited"
      ? errorResponse("You are sending feedback too quickly. Please wait a minute.", 429)
      : rl;
  }

  const parsed = await readJsonCapped(request);
  if (parsed.tooLarge) return errorResponse("That request is too large.", 413);
  if (parsed.malformed) return errorResponse("Malformed request.", 400);
  const body = parsed.body;

  const message = String(body?.message ?? "").trim();
  const rawKind = String(body?.kind ?? "").trim();
  const kind = FEEDBACK_KINDS.includes(rawKind) ? rawKind : "Something else";
  const replyTo = String(body?.email ?? "").trim().slice(0, 200);

  if (!message) return errorResponse("Please write a message first.", 400);
  if (message.length > MAX_FEEDBACK_CHARS) {
    return errorResponse(`Please keep it under ${MAX_FEEDBACK_CHARS} characters.`, 400);
  }
  // Header injection guard: a newline in a header field could forge headers.
  const safeReply = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? replyTo : "";

  const text =
    `Type: ${kind}\n` +
    `Reply-to: ${safeReply || "(not given)"}\n` +
    `Sent from: abilityfinder.ca feedback form\n` +
    `\n${message}\n`;

  try {
    await env.FEEDBACK_MAIL.send({
      from: "feedback@abilityfinder.ca",
      to: "abeehaconstruction@gmail.com",
      subject: `AbilityFinder feedback — ${kind}`,
      text,
      ...(safeReply ? { replyTo: safeReply } : {}),
    });
  } catch (err) {
    console.error("feedback send failed:", err?.message ?? err);
    // Don't lose their words — tell them the mail-app route still works.
    return errorResponse("Could not send from here. Try the 'open my email app' option instead.", 502);
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Public report endpoint. It contains no user data, only
 * the health of links we already publish. Making it public also means anyone who
 * spots a dead link can see it's known. noindex so it stays out of search.
 */
async function handleLinkHealth(request, env) {
  if (!env.LINK_HEALTH) return errorResponse("Link health is not configured.", 503);

  let raw;
  try {
    raw = await env.LINK_HEALTH.get(REPORT_KEY);
  } catch (err) {
    console.error("link-health KV read failed:", err?.message ?? err);
    return errorResponse("Link health is temporarily unavailable.", 503);
  }
  if (!raw) {
    return new Response(
      JSON.stringify({ status: "no report yet — the three-hour check has not run" }, null, 2),
      { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } }
    );
  }
  return new Response(raw, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const redirect = redirectCanonicalHttp(url);
    if (redirect) return redirect;

    let response;
    if (url.pathname === "/api/ask") response = await handleAsk(request, env);
    else if (url.pathname === "/api/feedback") response = await handleFeedback(request, env);
    else if (url.pathname === "/api/link-health") response = await handleLinkHealth(request, env);
    // Everything else is the static site, served straight from ./public.
    else response = await env.ASSETS.fetch(request);
    return withTransportSecurity(response, url);
  },

  /** Batched link check (see wrangler.jsonc triggers.crons). */
  async scheduled(controller, env) {
    try {
      // Awaiting makes a cron failure visible in Cloudflare's Past Events. A
      // scheduled handler already waits for its returned promise, so waitUntil
      // is unnecessary here.
      const report = await runLinkCheck(env, new Date(controller.scheduledTime).toISOString());
      const { coverage, run } = report;
      if (run.broken.length > 0) {
        console.error(
          `link-check: ${run.broken.length}/${coverage.linksCheckedThisRun} BROKEN in batch ${coverage.batch}/${coverage.batches} — ` +
            run.broken.map((link) => `${link.status} ${link.url}`).join(" | ")
        );
      } else {
        console.log(
          `link-check: batch ${coverage.batch}/${coverage.batches} complete ` +
            `(${coverage.linksCheckedThisRun} links; ${coverage.linksPendingThisSweep} remain in this sweep)`
        );
      }
      if (run.unreachable.length > 0 || run.inconclusive.length > 0) {
        console.log(
          `link-check: ${run.unreachable.length} unreachable, ${run.inconclusive.length} inconclusive in this batch — verify by hand before changing data.js`
        );
      }
    } catch (error) {
      console.error("link-check failed:", error?.message ?? error);
      throw error;
    }
  },
};
