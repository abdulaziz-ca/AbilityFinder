"use strict";
const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat("en-CA"), pct = v => Math.round(v * 100) + "%";
const day = date => new Date(date + "T00:00:00Z").toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
const regions = new Intl.DisplayNames(["en"], { type: "region" });
const NICE = { ChromeDerivative: "Chrome-based browser", desktop: "Computer", mobile: "Phone", tablet: "Tablet" };
let data = null, period = 7, busy = false, leaving = false, loading = null;
try { period = [7, 30, 90].find(p => String(p) === localStorage.getItem("period")) || 7; } catch { /* storage is off */ }

const api = (path, body) => fetch("/api/" + path, body ? { method: "POST", body: JSON.stringify(body) } : {});
const text = (id, value) => { $(id).textContent = value; };
const sum = (rows, k) => rows.reduce((total, r) => total + r[k], 0);

function gate(message) {
  $("board").hidden = true;
  $("gate").hidden = false;
  text("gate-note", message);
}
function problem(message) {
  $("problem").hidden = !message;
  text("problem", message);
}

const load = () => busy || leaving ? loading : (loading = refresh());
async function refresh() {
  busy = $("refresh").disabled = true;
  try {
    const response = await api("numbers");
    if (response.status === 401) return gate("");
    if (response.status === 503 && (await response.clone().json()).error === "setup") return gate("The dashboard is not set up yet. It still needs its key and password in Cloudflare.");
    if (!response.ok) throw new Error();
    data = await response.json();
    $("gate").hidden = true;
    $("board").hidden = false;
    problem(data.failed.length ? "Some numbers did not load from Cloudflare. They show as a dash. Try Refresh in a minute." : "");
    draw();
  } catch {
    $("gate").hidden = true;
    $("board").hidden = false;
    problem(data ? "Could not get newer numbers. These are the last ones that loaded." : "Could not load the numbers. Check your internet, then use Refresh.");
    if (!data) text("summary", "");
  } finally {
    busy = $("refresh").disabled = false;
  }
}

function draw() {
  const ok = !data.failed.includes("people");
  const now = data.days.filter(d => d.ago < period), before = data.days.filter(d => d.ago >= period && d.ago < period * 2);
  const visits = sum(now, "visits"), views = sum(now, "views"), best = now.reduce((a, b) => b.views > a.views ? b : a);
  document.querySelectorAll("[data-period]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.period) === period)));
  text("summary", !ok ? "Visitor numbers did not load." : !views ? `No visits from real people in the last ${period} days.`
    : `${fmt.format(visits)} ${visits === 1 ? "visit" : "visits"} from real people in the last ${period} days. Busiest day: ${day(best.date)}, with ${fmt.format(best.views)} pages viewed. Another ${fmt.format(sum(now, "robots"))} page views were automated and are left out.`);
  text("visits", ok ? fmt.format(visits) : "–");
  text("views", ok ? fmt.format(views) : "–");
  for (const [id, k] of [["visits-note", "visits"], ["views-note", "views"]]) {
    const change = sum(now, k) - sum(before, k), rounded = [...now, ...before].some(d => d.rounded) ? " (rounded)" : "";
    text(id, !ok ? "" : period === 90 ? "The longest period Cloudflare keeps" : change ? `${fmt.format(Math.abs(change))} ${change > 0 ? "more" : "fewer"} than the ${period} days before${rounded}` : `Same as the ${period} days before`);
  }
  const rows = kind => data.top.filter(r => r.period === period && r.kind === kind);
  const share = (list, k, test) => sum(list, k) ? pct(sum(list.filter(r => test(r.name)), k) / sum(list, k)) : "–";
  text("phones", share(rows("device"), "views", n => n !== "desktop"));
  text("linked", share(rows("source"), "visits", n => n !== "Typed in or unknown"));
  for (const [kind, k, max] of [["page", "views", 10], ["source", "visits", 8], ["country", "visits", 8], ["device", "views", 4], ["browser", "views", 5]]) list(kind, rows(kind), k, max, ok);

  const l = data.limits, meter = (id, value, limit) => {
    text(id, l ? fmt.format(value) : "–");
    $(id + "-bar").style.width = (l ? Math.min(100, value / limit * 100) : 0) + "%";
    $(id + "-bar").className = l && value / limit > .8 ? "high" : "";
  };
  meter("requests", l?.requests, 1e5);
  meter("ai", l?.ai, 1e4);
  text("errors", l ? `Errors in the last 7 days: ${fmt.format(l.errors)}.` : "");
  text("load", l?.load ? l.load.toFixed(1) + " s" : "–");
  text("broken", data.links ? fmt.format(data.links.broken) : "–");
  text("links-note", data.links ? `Checked so far this round: ${data.links.checked == null ? "unknown" : fmt.format(data.links.checked)} of ${fmt.format(data.links.total)}. Another ${fmt.format(data.links.refused)} refused our automatic check, which is common on city sites.` : "No link check to show yet.");

  bars("daily", now, "views", "pages viewed", ok);
  bars("everything", now, "addresses", "internet addresses", !data.failed.includes("everything"));
  $("table").replaceChildren(...[...now].reverse().map(d => {
    const row = document.createElement("tr"), all = !data.failed.includes("everything");
    [day(d.date), ok && d.visits, ok && d.views, ok && d.robots, all && d.addresses].forEach((v, i) => {
      const cell = document.createElement(i ? "td" : "th");
      if (!i) cell.scope = "row";
      cell.textContent = typeof v === "number" ? fmt.format(v) : v || "–";
      row.append(cell);
    });
    return row;
  }));
  text("updated", `Updated ${new Date(data.at).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" })} (every 5 minutes while this page is open)`);
}

function label(kind, name) {
  if (kind === "page") return name === "/" ? "Home page" : name.startsWith("/guides/") ? "Guide: " + name.slice(8).replaceAll("-", " ") : name;
  if (kind === "country" && /^[A-Z]{2}$/.test(name)) return regions.of(name) || name;
  return NICE[name] || name;
}
function list(kind, rows, k, max, ok) {
  rows = rows.filter(r => r[k] > 0).sort((a, b) => b[k] - a[k]);
  if (!rows.length) {
    const li = document.createElement("li");
    li.className = "small";
    li.textContent = ok ? "Nothing yet in this period." : "Did not load.";
    return $(kind).replaceChildren(li);
  }
  $(kind).replaceChildren(...rows.slice(0, max).map(r => {
    const li = document.createElement("li"), name = document.createElement("span"), value = document.createElement("b"), bar = document.createElement("div"), fill = document.createElement("i");
    li.className = "row"; bar.className = "bar";
    name.textContent = label(kind, r.name); value.textContent = fmt.format(r[k]);
    fill.style.width = r[k] / rows[0][k] * 100 + "%";
    bar.append(fill); li.append(name, value, bar);
    return li;
  }));
}

function bars(id, rows, k, words, ok) {
  const box = $(id);
  if (!ok) { box.textContent = "This chart did not load."; return; }
  const W = box.clientWidth, H = box.clientHeight, left = 44, top = 12, bottom = 28;
  const most = Math.max(...rows.map(r => r[k])), raw = Math.max(1, most / 4), power = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].find(m => m * power >= raw) * power), high = Math.max(4 * step, Math.ceil(most / step) * step);
  const y = v => H - bottom - v / high * (H - top - bottom), slot = (W - left) / rows.length, wide = Math.min(48, slot * .7);
  const el = (tag, attrs, content) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [a, v] of Object.entries(attrs)) node.setAttribute(a, v);
    if (content != null) node.textContent = content;
    return node;
  };
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${words} each day for the last ${rows.length} days. Highest: ${fmt.format(most)}. The table below has every day.` });
  for (let v = 0; v <= high; v += step) svg.append(el("line", { x1: left, x2: W, y1: y(v), y2: y(v) }), el("text", { x: left - 8, y: y(v) + 4, "text-anchor": "end" }, v >= 1e4 ? v / 1000 + "k" : fmt.format(v)));
  const every = Math.ceil(rows.length / Math.max(2, Math.floor((W - left) / 76)));
  const tip = document.createElement("div");
  tip.className = "tip"; tip.hidden = true;
  rows.forEach((r, i) => {
    const middle = left + slot * (i + .5), h = H - bottom - y(r[k]), corner = Math.min(4, wide / 2, h);
    const x = middle - wide / 2, base = H - bottom;
    if (h > 0) svg.append(el("path", { class: "mark", d: `M${x},${base}V${base - h + corner}q0,${-corner} ${corner},${-corner}h${wide - 2 * corner}q${corner},0 ${corner},${corner}V${base}Z` }));
    if ((rows.length - 1 - i) % every === 0) svg.append(el("text", { x: Math.min(middle, W - 22), y: H - 7, "text-anchor": "middle" }, day(r.date)));
    const hit = el("rect", { class: "hit", x: left + slot * i, y: top, width: slot, height: base - top });
    hit.addEventListener("pointerenter", () => {
      tip.textContent = `${day(r.date)}: ${fmt.format(r[k])} ${words}`;
      tip.hidden = false;
      tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, middle - tip.offsetWidth / 2)) + "px";
    });
    svg.append(hit);
  });
  svg.addEventListener("pointerleave", () => { tip.hidden = true; });
  box.replaceChildren(svg, tip);
}

document.querySelectorAll("[data-period]").forEach(b => b.addEventListener("click", () => {
  period = Number(b.dataset.period);
  try { localStorage.setItem("period", period); } catch { /* storage is off */ }
  if (data) draw();
}));
$("sign-in").addEventListener("submit", async e => {
  e.preventDefault();
  const button = e.target.querySelector("button");
  button.disabled = true;
  text("gate-note", "");
  try {
    const { status } = await api("sign-in", { password: $("password").value });
    if (status === 200) { $("password").value = ""; await load(); }
    else text("gate-note", status === 401 ? "That password is not right." : status === 429 ? "Too many tries. Wait a minute, then try again." : "Something went wrong. Try again.");
  } catch { text("gate-note", "Could not connect. Check your internet."); }
  button.disabled = false;
});
$("refresh").addEventListener("click", load);
$("sign-out").addEventListener("click", async () => {
  // A refresh still under way would sign this device back in, so it finishes first.
  leaving = true;
  await loading;
  try { if (!(await api("sign-out", {})).ok) throw new Error(); data = null; gate("You are signed out."); }
  catch { problem("Could not sign out. Check your internet and try again."); }
  leaving = false;
});
let width = innerWidth;
addEventListener("resize", () => { if (data && innerWidth !== width) { width = innerWidth; draw(); } });
const stale = () => data && Date.now() - Date.parse(data.at) > 5 * 60e3;
setInterval(() => { if (!document.hidden && stale()) load(); }, 60e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden && stale()) load(); });
load();
