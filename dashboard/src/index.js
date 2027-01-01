import { collect } from "./collect.js";
import { fill, readHistory, historyCsv, saveHistory } from "./history.js";

const COOKIE = "__Host-traffic", KEEP = 180 * 86400, FRESH = 5 * 60e3, MIN_PASSWORD = 12;
const enc = new TextEncoder();
const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers } });
const ready = env => !!(env.ANALYTICS_TOKEN && env.ACCOUNT_ID && env.ZONE_ID && env.DASH_PASSWORD?.length >= MIN_PASSWORD);

// Changing the password or the key signs every device out.
const key = env => crypto.subtle.importKey("raw", enc.encode(`${env.DASH_PASSWORD}\n${env.ANALYTICS_TOKEN}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
const sign = async (env, text) => hex(await crypto.subtle.sign("HMAC", await key(env), enc.encode(text)));

async function verify(env, text, signature) {
  if (!/^[0-9a-f]{64}$/.test(signature || "")) return false;
  return crypto.subtle.verify("HMAC", await key(env), Uint8Array.from(signature.match(/../g), h => parseInt(h, 16)), enc.encode(text));
}
const session = async (env, now) => {
  const until = Math.floor(now / 1000) + KEEP;
  return `${COOKIE}=${until}.${await sign(env, "session:" + until)}; Path=/; Max-Age=${KEEP}; HttpOnly; Secure; SameSite=Lax`;
};
async function signedIn(request, env, now) {
  const value = (request.headers.get("Cookie") || "").split(/;\s*/).find(c => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1) || "";
  const [until, signature] = value.split(".");
  return /^\d{1,12}$/.test(until) && Number(until) * 1000 > now && await verify(env, "session:" + until, signature) ? Number(until) : 0;
}

// Stops reading at 2,000 bytes, so nobody can fill the memory before signing in.
async function shortBody(request) {
  const reader = request.body?.getReader(), decoder = new TextDecoder();
  let size = 0, text = "";
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.byteLength) > 2000) { await reader.cancel().catch(() => {}); return ""; }
    text += decoder.decode(value, { stream: true });
  }
  return text;
}

function analytics(env, now) {
  return { now, accountId: env.ACCOUNT_ID, zoneId: env.ZONE_ID, async gql(query, variables) {
    const response = await fetch("https://api.cloudflare.com/client/v4/graphql", { method: "POST", headers: { Authorization: `Bearer ${env.ANALYTICS_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    if (!response.ok || body.errors?.length) throw new Error("Cloudflare analytics failed");
    return body.data;
  } };
}

let latest = null, running = null, lastFill = -Infinity;
async function numbers(env, now, ctx) {
  if (latest && now - Date.parse(latest.at) < FRESH && latest.at.slice(0, 10) === new Date(now).toISOString().slice(0, 10)) return latest;
  running ||= (async () => {
    const linkCalls = Number(!!env.LINK_HEALTH);
    const [links, snapshot] = await Promise.all([
      env.LINK_HEALTH?.get("latest", "json").catch(() => null),
      readHistory(env.HISTORY, now, 27 - linkCalls)
    ]);
    const { days: history, failed: historyFailed, reads, unread } = snapshot;
    const canSave = ctx && env.HISTORY && now - lastFill >= 3600e3;
    if (canSave) lastFill = now;
    const result = await collect({ ...analytics(env, now), links, history, historyFailed, unread,
      // Reserve the limits query and the two live queries. Reuse the final-day
      // results for both the response and the background writes.
      backfillBudget: 27 - linkCalls - reads,
      save: canSave ? results => ctx.waitUntil(saveHistory(env.HISTORY, history, results, now)
        .catch(() => console.warn("Some traffic history could not be saved"))) : undefined
    });
    if (!result.failed.length) latest = result;
    return result;
  })().finally(() => { running = null; });
  return running;
}

export default {
  async scheduled(_event, env) {
    if (ready(env)) await fill({ ...analytics(env, Date.now()), kv: env.HISTORY });
  },
  async fetch(request, env, ctx) {
    const { pathname, origin } = new URL(request.url), now = Date.now();
    if (!pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    if (!ready(env)) return json(503, { error: "setup" });

    if (pathname === "/api/numbers" && request.method === "GET") {
      if (!await signedIn(request, env, now)) return json(401, { error: "signin" });
      return json(200, await numbers(env, now, ctx));
    }
    if (pathname === "/api/export" && request.method === "GET") {
      if (!await signedIn(request, env, now)) return json(401, { error: "signin" });
      if (!env.HISTORY) return json(503, { error: "history" });
      const { days, unread, failed } = await readHistory(env.HISTORY, now, 30);
      if (unread.size || failed) return json(503, { error: "history" });
      return new Response(historyCsv(days), { headers: {
        "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="traffic-history.csv"',
        "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"
      } });
    }
    if (request.method !== "POST" || request.headers.get("Origin") !== origin) return json(403, { error: "refused" });
    if (pathname === "/api/sign-out") return json(200, {}, { "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
    if (pathname === "/api/sign-in") {
      const { success } = await env.SIGN_IN_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
      if (!success) return json(429, { error: "wait" });
      const text = await shortBody(request);
      let password;
      try { password = JSON.parse(text).password; } catch { password = null; }
      // Comparing signatures takes the same time however close the guess is.
      if (typeof password !== "string" || !await verify(env, "password:" + password, await sign(env, "password:" + env.DASH_PASSWORD))) return json(401, { error: "password" });
      return json(200, {}, { "Set-Cookie": await session(env, now) });
    }
    return json(404, { error: "missing" });
  }
};
