"use strict";
const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat("en-CA"), one = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 1 }), pct = v => Math.round(v * 100) + "%";
const when = (date, options) => new Date(date + "T00:00:00Z").toLocaleDateString("en-CA", { timeZone: "UTC", ...options });
const day = date => when(date, { month: "short", day: "numeric" }), fullDay = date => when(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const regions = new Intl.DisplayNames(["en"], { type: "region" });
const NICE = { ChromeDerivative: "Chrome-based browser", desktop: "Computer", mobile: "Phone", tablet: "Tablet" };
const PERIODS = ["7", "30", "90", "365", "all"];
// Addresses are counted per day, so adding days together would count the same one twice.
const METRICS = [
  { k: "visits", name: "Visits", unit: "visits" },
  { k: "views", name: "Pages viewed", unit: "pages viewed" },
  { k: "robots", name: "Automated views", unit: "automated views" },
  { k: "addresses", name: "All traffic, a day", unit: "internet addresses", mean: true },
];
let data = null, period = "30", metric = METRICS[0], busy = false, leaving = false, loading = null;
const remember = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
period = PERIODS.find(p => p === remember("period")) || period;
metric = METRICS.find(m => m.k === remember("metric")) || metric;

const api = (path, body) => fetch("/api/" + path, body ? { method: "POST", body: JSON.stringify(body) } : {});
const text = (id, value) => { $(id).textContent = value; };
const node = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const svg = (tag, attrs = {}, content) => {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [a, v] of Object.entries(attrs)) n.setAttribute(a, v);
  if (content != null) n.textContent = content;
  return n;
};
// A day that was never counted is null. It must never turn into a zero.
const known = (rows, k) => rows.filter(r => r[k] != null);
const total = (rows, k) => known(rows, k).reduce((n, r) => n + r[k], 0);
const value = (rows, m) => { const r = known(rows, m.k); return !r.length ? null : m.mean ? total(r, m.k) / r.length : total(r, m.k); };
const show = v => v == null ? "–" : fmt.format(Math.round(v));
const length = () => period === "all" ? data.days.length : Number(period);
const current = () => data.days.slice(-length());
const earlier = () => period === "all" ? [] : data.days.slice(0, -length()).slice(-length());
const range = rows => `${when(rows[0].date, { month: "short", day: "numeric", year: "numeric" })} to ${when(rows.at(-1).date, { month: "short", day: "numeric", year: "numeric" })}`;
const spoken = () => period === "all" ? "since launch" : period === "365" ? data.days.length < 365 ? "since launch, less than a year ago" : "in the last year" : `in the last ${period} days`;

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
    problem(data.failed.length ? "Some numbers did not load from Cloudflare. They show as a dash. Try Refresh in a minute." : data.saved?.missing ? `Still collecting ${fmt.format(data.saved.missing)} older ${data.saved.missing === 1 ? "day" : "days"}. Check back in an hour.` : "");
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
  drawPeriod();
  months();
  saved();
  limits();
  text("since", when(data.peopleSince, { month: "long", day: "numeric", year: "numeric" }));
  text("updated", `Updated ${new Date(data.at).toLocaleTimeString("en-CA", { timeStyle: "short" })}`);
}

function drawPeriod() {
  const now = current(), before = earlier(), visits = value(now, METRICS[0]);
  document.querySelectorAll("[data-period]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.period === period)));
  text("summary", visits == null ? "Visitor numbers did not load." : visits ? `${fmt.format(visits)} ${visits === 1 ? "visit" : "visits"} from real people ${spoken()}.` : `No visits from real people ${spoken()}.`);

  $("metrics").replaceChildren(...METRICS.map(m => {
    const v = value(now, m), change = compare(now, m);
    const button = node("button", { type: "button" }, node("span", { textContent: m.name }), node("b", { textContent: show(v) }), change);
    button.setAttribute("aria-pressed", String(m === metric));
    button.addEventListener("click", () => { metric = m; remember("metric", m.k); drawPeriod(); $("metrics").children[METRICS.indexOf(m)].focus(); });
    return button;
  }));
  chart(now, before);
  calendar();

  const people = known(now, "visits"), best = people.length ? people.reduce((a, b) => b.views > a.views ? b : a) : null;
  const rows = kind => data.top.filter(r => String(r.period) === period && r.kind === kind);
  const share = (list, k, test) => total(list, k) ? pct(total(list.filter(r => test(r.name)), k) / total(list, k)) : "–";
  const fact = (label, big, small) => node("div", {}, node("span", { className: "small", textContent: label }), node("b", { textContent: big }), node("span", { className: "small", textContent: small }));
  $("facts").replaceChildren(
    fact("Busiest day", best?.views ? day(best.date) : "–", best?.views ? `${fmt.format(best.views)} pages viewed` : ""),
    fact("Average visits a day", people.length ? one.format(total(people, "visits") / people.length) : "–", people.length ? `Over ${fmt.format(people.length)} counted ${people.length === 1 ? "day" : "days"}` : ""),
    fact("On a phone or tablet", share(rows("device"), "views", n => n === "mobile" || n === "tablet"), "Share of pages viewed"),
    fact("Came from another site", share(rows("source"), "visits", n => n !== "Typed in or unknown"), "Share of visits, such as search or a link"));
  for (const [kind, k, max] of [["page", "views", 8], ["source", "visits", 8], ["country", "visits", 8], ["device", "views", 4], ["browser", "views", 5]]) list(kind, rows(kind), k, max);

  const cell = v => node("td", { textContent: show(v) });
  $("table").replaceChildren(...[...now].reverse().map(d => node("tr", {}, node("th", { scope: "row", textContent: fullDay(d.date) }), ...METRICS.map(m => cell(d[m.k])))));
}

function compare(now, m) {
  const n = node("i"), counted = known(now, m.k), people = m.k !== "addresses";
  if (!counted.length) { n.textContent = "Did not load"; return n; }
  const since = counted.length < now.length ? `${counted.length} of ${now.length} days counted` : "";
  // Today is not over, so only finished days are compared, and only whole, exact periods.
  const size = length(), done = data.days.slice(0, -1), a = done.slice(-size), b = done.slice(0, -size).slice(-size);
  const fair = period !== "all" && b.length === size && [...a, ...b].every(d => d[m.k] != null && !(people && d.rough));
  if (!fair) { n.textContent = since || (people && now.some(d => d.rough) ? "Older days are rounded" : m.mean ? "Robots included" : ""); return n; }
  const change = Math.round(value(a, m)) - Math.round(value(b, m)), span = period === "365" ? "year" : `${period} days`;
  n.textContent = change ? `${change > 0 ? "▲" : "▼"} ${fmt.format(Math.abs(change))} ${change > 0 ? "more" : "fewer"} than the ${span} before, full days only` : `Same as the ${span} before, full days only`;
  if (change > 0 && m.k !== "robots") n.className = "up";
  return n;
}

// Long periods are drawn in weeks that end today, so every full point covers seven days.
function points(rows) {
  const size = rows.length > 120 ? 7 : 1, out = [];
  for (let end = rows.length; end > 0; end -= size) {
    const part = rows.slice(Math.max(0, end - size), end), have = known(part, metric.k);
    out.unshift({ from: part[0].date, to: part.at(-1).date, size: part.length, days: have.length, rough: metric.k !== "addresses" && have.some(d => d.rough), v: value(part, metric) });
  }
  return { size, out };
}

function chart(now, before) {
  const box = $("chart"), { size, out } = points(now), whole = before.length === now.length && known(before, metric.k).length === before.length && !(metric.k !== "addresses" && before.some(d => d.rough));
  const old = whole ? points(before).out : [], span = period === "365" ? "year" : `${period} days`;
  $("legend").replaceChildren(...(old.length ? [node("span", { textContent: metric.name }), node("span", { className: "before", textContent: `The ${span} before` })] : []));
  const first = out.findIndex(p => p.v != null);
  text("chart-note", `${size === 7 ? (metric.mean ? "Each point is the average day of one week." : "Each point is one week.") : "Each point is one day."} ${range(now)}. Today is not over yet.${metric.mean ? " Robots are included, so do not read this as people." : ""}${first > 0 ? ` Real people were not counted before ${day(data.peopleSince)}.` : ""}${out.some(p => p.rough) ? " Older days are rounded to tens by Cloudflare, so a small day can show as 0." : ""}`);
  if (first < 0) {
    for (const k of ["onpointermove", "onpointerdown", "onpointerleave", "onblur", "onkeydown"]) box[k] = null;
    for (const a of ["tabindex", "role", "aria-label"]) box.removeAttribute(a);
    box.replaceChildren(node("p", { className: "dim", textContent: "This chart did not load." }));
    return;
  }

  const W = box.clientWidth, H = box.clientHeight, left = 42, right = 8, top = 10, bottom = 28, base = H - bottom;
  const most = Math.max(...out.map(p => p.v || 0), ...old.map(p => p.v || 0)), raw = Math.max(1, most / 4), power = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].find(m => m * power >= raw) * power), high = Math.max(4 * step, Math.ceil(most / step) * step);
  const x = i => left + 6 + (out.length > 1 ? i / (out.length - 1) : .5) * (W - left - right - 12), y = v => base - v / high * (base - top);
  const picture = svg("svg", { viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" });
  for (let v = 0; v <= high; v += step) picture.append(svg("line", { class: "grid", x1: left, x2: W, y1: y(v), y2: y(v) }), svg("text", { x: left - 10, y: y(v) + 4, "text-anchor": "end" }, v >= 1e4 ? v / 1000 + "k" : fmt.format(v)));
  if (first > 0) {
    picture.append(svg("rect", { class: "void", x: left, y: top, width: Math.max(0, x(first) - left), height: base - top, rx: 6 }));
    if (x(first) - left > 130) picture.append(svg("text", { x: (left + x(first)) / 2, y: (top + base) / 2, "text-anchor": "middle" }, "Not counted yet"));
  }
  const path = list => list.reduce((d, p, i) => p.v == null ? d : d + (i && list[i - 1].v != null ? "L" : "M") + x(i).toFixed(1) + "," + y(p.v).toFixed(1), "");
  // Each unbroken run gets its own fill, so a missing day leaves a gap.
  for (let i = 0, start = -1; i <= out.length; i++) {
    const has = i < out.length && out[i].v != null;
    if (has && start < 0) start = i;
    if (!has && start >= 0) { picture.append(svg("path", { class: "area", d: `M${x(start)},${base}` + out.slice(start, i).map((p, j) => `L${x(start + j).toFixed(1)},${y(p.v).toFixed(1)}`).join("") + `L${x(i - 1)},${base}Z` })); if (i - start === 1) picture.append(svg("circle", { class: "dot", cx: x(start), cy: y(out[start].v), r: 4 })); start = -1; }
  }
  if (old.length) picture.append(svg("path", { class: "past", d: path(old) }));
  picture.append(svg("path", { class: "line", d: path(out) }));
  const every = Math.ceil(out.length / Math.max(2, Math.floor((W - left) / 84)));
  out.forEach((p, i) => { if ((out.length - 1 - i) % every === 0) picture.append(svg("text", { x: Math.max(left + 20, Math.min(x(i), W - 22)), y: H - 6, "text-anchor": "middle" }, day(p.to))); });

  const cross = svg("line", { class: "cross", y1: top, y2: base, visibility: "hidden" }), dot = svg("circle", { class: "dot", r: 5.5, visibility: "hidden" });
  picture.append(cross, dot);
  const tip = node("div", { className: "tip", hidden: true });
  let at = -1;
  const pick = i => {
    at = Math.max(0, Math.min(out.length - 1, i));
    const p = out[at], o = old[at];
    cross.setAttribute("x1", x(at)); cross.setAttribute("x2", x(at)); cross.setAttribute("visibility", "visible");
    dot.setAttribute("visibility", p.v == null ? "hidden" : "visible");
    if (p.v != null) { dot.setAttribute("cx", x(at)); dot.setAttribute("cy", y(p.v)); }
    const today = p.to === data.days.at(-1).date;
    tip.replaceChildren(node("span", { textContent: size === 1 ? fullDay(p.to) + (today ? ", so far" : "") : `${day(p.from)} to ${day(p.to)}${today ? ", so far" : ""}` }),
      node("b", { textContent: p.v == null ? "Not counted" : `${p.rough ? "About " : ""}${show(p.v)} ${metric.unit}${metric.mean && size > 1 ? " a day" : ""}` }),
      ...(p.rough ? [node("span", { textContent: "Rounded by Cloudflare" })] : []),
      ...(size > 1 && p.v != null && p.days < 7 ? [node("span", { textContent: `Only ${p.days} ${p.days === 1 ? "day" : "days"} counted` })] : []),
      ...(o?.v != null ? [node("span", { textContent: `Before: ${show(o.v)}` })] : []));
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x(at) + (x(at) > W / 2 ? -tip.offsetWidth - 16 : 16))) + "px";
  };
  const clear = () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); at = -1; };
  box.onpointermove = box.onpointerdown = e => pick(Math.round((e.clientX - box.getBoundingClientRect().left - left - 6) / (W - left - right - 12) * (out.length - 1)));
  box.onpointerleave = box.onblur = clear;
  box.onkeydown = e => {
    const to = { ArrowLeft: (at < 0 ? out.length : at) - 1, ArrowRight: at + 1, Home: 0, End: out.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); pick(to); } else if (e.key === "Escape") clear();
  };
  tip.setAttribute("role", "status");
  box.tabIndex = 0;
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", `${metric.name} ${spoken()}. Highest: ${show(Math.max(...out.map(p => p.v || 0)))}. Use the left and right arrow keys to hear each ${size === 7 ? "week" : "day"}. The tables below have every number.`);
  box.replaceChildren(picture, tip);
}

function calendar() {
  const use = metric.k, have = known(data.days, use).map(d => d[use]).filter(Boolean).sort((a, b) => a - b);
  const cuts = [.25, .5, .75].map(q => have[Math.floor(q * (have.length - 1))] ?? 0);
  const level = v => v === 0 ? 0 : 1 + cuts.filter(c => v > c).length;
  const gap = 4, left = 34, top = 22, start = new Date(data.days[0].date + "T00:00:00Z").getUTCDay();
  const weeks = Math.ceil((start + data.days.length) / 7), cell = Math.max(14, Math.min(26, Math.floor(($("calendar").clientWidth - left - 40) / weeks) - gap));
  const W = left + weeks * (cell + gap) + 40, H = top + 7 * (cell + gap);
  const picture = svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${metric.name} on each of ${fmt.format(data.days.length)} days since launch. The tables below have the numbers.` });
  [["Mon", 1], ["Wed", 3], ["Fri", 5]].forEach(([name, row]) => picture.append(svg("text", { x: 0, y: top + row * (cell + gap) + cell / 2 + 4 }, name)));
  let last = -9;
  data.days.forEach((d, i) => {
    const column = Math.floor((start + i) / 7), row = (start + i) % 7, v = d[use], x = left + column * (cell + gap);
    if ((d.date.endsWith("-01") || !i) && column - last > 2) { picture.append(svg("text", { x, y: 12 }, when(d.date, d.date.slice(5, 7) === "01" ? { month: "short", year: "numeric" } : { month: "short" }))); last = column; }
    const box = svg("rect", { class: v == null ? "day unknown" : "day h" + level(v), x: v == null ? x + .5 : x, y: top + row * (cell + gap) + (v == null ? .5 : 0), width: v == null ? cell - 1 : cell, height: v == null ? cell - 1 : cell, rx: 4 });
    box.append(svg("title", {}, `${fullDay(d.date)}: ${v == null ? "not counted" : `${d.rough && use !== "addresses" ? "about " : ""}${fmt.format(v)} ${metric.unit}`}`));
    picture.append(box);
  });
  text("calendar-note", `${metric.name.replace(", a day", "")}. Launched ${when(data.launch, { month: "long", day: "numeric", year: "numeric" })}, ${fmt.format(data.days.length - 1)} days ago.${have.length && known(data.days, use).length < data.days.length ? " Dotted days were not counted." : ""}${use !== "addresses" && data.days.some(d => d.rough) ? " Older days are rounded to tens." : ""}`);
  $("calendar").replaceChildren(picture);
  $("calendar").scrollLeft = W;
}

function months() {
  const groups = new Map();
  for (const d of data.days) { const m = d.date.slice(0, 7); if (!groups.has(m)) groups.set(m, []); groups.get(m).push(d); }
  const thisMonth = data.days.at(-1).date.slice(0, 7);
  $("months").replaceChildren(...[...groups].reverse().map(([m, rows]) => node("tr", {},
    node("th", { scope: "row", textContent: when(m + "-01", { month: "long", year: "numeric" }) + (m === thisMonth ? ", so far" : "") }),
    ...METRICS.map(x => {
      const part = known(rows, x.k).length, size = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(), cell = node("td", { textContent: show(value(rows, x)) });
      if (part && part < size && m !== thisMonth) cell.append(node("span", { className: "small", textContent: ` (${part} days)` }));
      return cell;
    }))));
}

function saved() {
  const s = data.saved || { days: 0 };
  $("export").hidden = !s.days;
  text("saved", s.days ? `${fmt.format(s.days)} finished days are saved for good, up to ${when(s.to, { month: "long", day: "numeric", year: "numeric" })}. They stay after Cloudflare deletes its own copy.` : "Nothing is saved yet. The first copy is made within a few minutes of opening this page.");
}

function limits() {
  const l = data.limits, meter = (id, v, limit) => {
    text(id, l ? fmt.format(v) : "–");
    $(id + "-bar").style.width = (l ? Math.min(100, v / limit * 100) : 0) + "%";
    $(id + "-bar").className = l && v / limit > .8 ? "high" : "";
  };
  meter("requests", l?.requests, 1e5);
  meter("ai", l?.ai, 1e4);
  text("errors", l ? `Errors in the last 7 days: ${fmt.format(l.errors)}.` : "");
  text("load", l?.load ? l.load.toFixed(1) + " s" : "–");
  text("broken", data.links ? fmt.format(data.links.broken) : "–");
  text("links-note", data.links ? `Checked so far this round: ${data.links.checked == null ? "unknown" : fmt.format(data.links.checked)} of ${fmt.format(data.links.total)}. Another ${fmt.format(data.links.refused)} refused our automatic check, which is common on city sites.` : "No link check to show yet.");
}

function label(kind, name) {
  if (kind === "page") return name === "/" ? "Home page" : name.startsWith("/guides/") ? "Guide: " + name.slice(8).replaceAll("-", " ") : name;
  if (kind === "country" && /^[A-Z]{2}$/.test(name)) return String.fromCodePoint(...[...name].map(c => 127397 + c.charCodeAt(0))) + " " + (regions.of(name) || name);
  return name === "Other" ? "All others" : NICE[name] || name;
}
function list(kind, rows, k, max, all = false) {
  rows = rows.filter(r => r[k] > 0).sort((a, b) => (a.name === "Other") - (b.name === "Other") || b[k] - a[k]);
  if (!rows.length) return $(kind).replaceChildren(node("li", { className: "small", textContent: data.failed.some(f => f === "people" || f === "history") ? "Did not load." : "Nothing yet in this period." }));
  const most = Math.max(...rows.map(r => r[k]));
  const items = rows.slice(0, all ? rows.length : max).map(r => {
    const fill = node("i"), li = node("li", { className: "row" }, fill, node("span", { textContent: label(kind, r.name) }), node("b", { textContent: fmt.format(r[k]) }));
    fill.style.width = r[k] / most * 100 + "%";
    return li;
  });
  if (rows.length > max) {
    const more = node("button", { type: "button", textContent: all ? "Show fewer" : `Show ${rows.length - max} more` });
    more.setAttribute("aria-expanded", String(all));
    more.addEventListener("click", () => { list(kind, rows, k, max, !all); $(kind).querySelector("button").focus(); });
    items.push(node("li", {}, more));
  }
  $(kind).replaceChildren(...items);
}

document.querySelectorAll("[data-period]").forEach(b => b.addEventListener("click", () => {
  period = b.dataset.period;
  remember("period", period);
  if (data) drawPeriod();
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
addEventListener("resize", () => { if (data && innerWidth !== width) { width = innerWidth; chart(current(), earlier()); calendar(); } });
const stale = () => data && Date.now() - Date.parse(data.at) > 5 * 60e3;
setInterval(() => { if (!document.hidden && stale()) load(); }, 60e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden && stale()) load(); });
load();
