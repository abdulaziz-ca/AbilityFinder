import { collect } from "./collect.js";

const COOKIE = "__Host-traffic", KEEP = 90 * 86400, FRESH = 5 * 60e3, MIN_PASSWORD = 12;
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

let latest = null, running = null;
async function numbers(env, now) {
  if (latest && now - Date.parse(latest.at) < FRESH) return latest;
  running ||= (async () => {
    const gql = async (query, variables) => {
      const response = await fetch("https://api.cloudflare.com/client/v4/graphql", { method: "POST", headers: { Authorization: `Bearer ${env.ANALYTICS_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
      const body = await response.json();
      if (!response.ok || body.errors?.length) throw new Error(body.errors?.[0]?.message || `Cloudflare answered ${response.status}`);
      return body.data;
    };
    const links = await env.LINK_HEALTH?.get("latest", "json").catch(() => null);
    const result = await collect({ gql, accountId: env.ACCOUNT_ID, zoneId: env.ZONE_ID, links, now });
    if (!result.failed.length) latest = result;
    return result;
  })().finally(() => { running = null; });
  return running;
}

export default {
  async fetch(request, env) {
    const { pathname, origin } = new URL(request.url), now = Date.now();
    if (!pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    if (!ready(env)) return json(503, { error: "setup" });

    if (pathname === "/api/numbers" && request.method === "GET") {
      const until = await signedIn(request, env, now);
      if (!until) return json(401, { error: "signin" });
      // Renewed only in its last month, so a late answer in another tab cannot undo a sign-out.
      const renew = until * 1000 - now < 30 * 86400e3 ? { "Set-Cookie": await session(env, now) } : {};
      return json(200, await numbers(env, now), renew);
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
