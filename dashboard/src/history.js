// UTC days and aggregate counts only. No visitor records or expiry on saved days.
export const DAY = 864e5;
export const LAUNCH = "2026-07-14", PEOPLE_SINCE = "2026-10-20";
export const KINDS = { page: "requestPath", country: "countryName", device: "deviceType", browser: "userAgentBrowser", source: "refererHost" };
export const HOST = "abilityfinder.ca";
export const KIND_NAMES = Object.keys(KINDS);
const FIELDS = ["visits", "views", "robots", "addresses", "requests"];
const keyFor = (part, date) => `traffic:${part}:${date}`;
export const dateOf = t => new Date(t).toISOString().slice(0, 10);
export const midnight = date => date + "T00:00:00Z";
export const datesBetween = (start, end) => {
  const result = [];
  for (let t = Date.parse(start), last = Date.parse(end); t <= last; t += DAY) result.push(dateOf(t));
  return result;
};
export const finalDate = now => dateOf(now - 2 * DAY);
const count = n => Number.isFinite(n) && n >= 0;
const known = n => count(n) ? n : null;
const hasZone = d => count(d?.addresses) && count(d?.requests);
const hasPeople = d => count(d?.visits) && count(d?.views) && count(d?.robots) && typeof d.rough === "boolean";
function validList(rows) {
  if (!Array.isArray(rows) || rows.length > 21) return false;
  let other = false;
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 3 || typeof row[0] !== "string" || !count(row[1]) || !count(row[2])) return false;
    if (row[0] === "Other") {
      if (other) return false;
      other = true;
    }
  }
  return rows.length <= 20 || other;
}
const validPeople = d => hasPeople(d) && KIND_NAMES.every(k => validList(d.top?.[k]));
export const complete = (date, d) => hasZone(d) && (date < PEOPLE_SINCE || hasPeople(d));
export function totals(date, d) {
  const people = date >= PEOPLE_SINCE && hasPeople(d) ? d : null;
  return { date, visits: known(people?.visits), views: known(people?.views), robots: known(people?.robots),
    addresses: known(d?.addresses), requests: known(d?.requests), rough: people?.rough ?? false };
}

export async function readHistory(kv, now, maxReads = Infinity) {
  const snapshot = { days: {}, failed: false, reads: 0, unread: new Set() };
  if (!kv) return snapshot;
  const keys = [];
  for (const date of datesBetween(LAUNCH, finalDate(now)).reverse()) {
    keys.push(keyFor("z", date));
    if (date >= PEOPLE_SINCE) keys.push(keyFor("p", date));
  }
  const batches = [];
  for (let i = 0; i < keys.length && batches.length < maxReads; i += 100) {
    const batch = keys.slice(i, i + 100);
    batches.push((async () => {
      let values;
      try { values = await kv.get(batch, "text"); }
      catch {
        snapshot.failed = true;
        for (const key of batch) snapshot.unread.add(key);
        return;
      }
      for (const key of batch) {
        const text = values.get(key);
        if (text == null) continue;
        try {
          const value = JSON.parse(text), date = key.slice(-10), zone = key.startsWith("traffic:z:");
          if (zone ? !hasZone(value) : !validPeople(value)) throw new Error("Invalid history value");
          // Whitelist fields so a bad copy cannot mask the other part of its day.
          const d = snapshot.days[date] ||= {};
          if (zone) Object.assign(d, { addresses: value.addresses, requests: value.requests });
          else Object.assign(d, { visits: value.visits, views: value.views, robots: value.robots, rough: value.rough, top: value.top });
        } catch { snapshot.failed = true; }
      }
    })());
  }
  snapshot.reads = batches.length;
  for (let i = batches.length * 100; i < keys.length; i++) snapshot.unread.add(keys[i]);
  if (snapshot.unread.size) snapshot.failed = true;
  await Promise.all(batches);
  return snapshot;
}

const recentlyEnded = (date, now) => now - Date.parse(date) <= 8 * DAY;

// Budget for independent, contiguous seven-day windows. Reserve the recently
// ended people days first, before exact counts age out. Otherwise start at the
// oldest day unless this run cannot reach every window; then rotate by hour.
export function windows(dates, now, history, { final = false, budget = 30, unread = new Set() } = {}) {
  const last = finalDate(now);
  if (!final) {
    const live = dates.filter(date => date > last);
    if (!live.length) return [];
    const start = live[0], end = live.at(-1);
    return [{ start, end, zone: true, rum: false },
      ...(end < PEOPLE_SINCE ? [] : [{ start: start < PEOPLE_SINCE ? PEOPLE_SINCE : start, end, zone: false, rum: true }])];
  }
  const recent = [], older = [];
  // Cloudflare rounds a whole query if part of it is old. Days near that cutoff
  // are asked for one at a time, which can still return their exact counts.
  const exactSince = dateOf(now - 11 * DAY), aloneBefore = dateOf(now - 6 * DAY);
  for (const part of ["z", "p"]) {
    const zone = part === "z", retention = (zone ? 364 : 183) * DAY, since = dateOf(now - retention);
    let group, previous;
    for (const date of dates) {
      if (date > last) break;
      const d = history[date], exactWindow = !zone && date >= exactSince;
      if (date < since || (!zone && date < PEOPLE_SINCE) || unread.has(keyFor(part, date)) ||
        (zone ? hasZone(d) : hasPeople(d) && !(d.rough && exactWindow))) {
        group = null;
        continue;
      }
      const time = Date.parse(date);
      if (!group || group.size === 7 || group.exactWindow !== exactWindow || (exactWindow && date <= aloneBefore) || (exactWindow && group.end < aloneBefore) || time - previous !== DAY) {
        group = { start: date, end: date, zone, rum: !zone, size: 0, exactWindow, expires: time + retention };
        (exactWindow ? recent : older).push(group);
      }
      group.end = date;
      group.size++;
      previous = time;
    }
  }
  older.sort((a, b) => a.expires - b.expires);
  // Shift the hourly rotation by one each UTC day. Daily cron runs then get
  // a different start too, even if the number of windows is a multiple of 24.
  const hour = Math.floor(now / 3600e3);
  const start = older.length && older.length + recent.length > budget
    ? (Math.floor(hour / 24) + hour % 24) % older.length : 0;
  const jobs = [];
  let writes = 0;
  for (const job of [...recent, ...older.slice(start), ...older.slice(0, start)]) {
    if (jobs.length >= budget) break;
    if (writes + job.size > 200) continue;
    jobs.push(job);
    writes += job.size;
  }
  return jobs;
}

const protectedName = name => name === "Typed in or unknown" || name === "Unknown";
// Keep the largest names and both special labels. An existing Other already
// represents folded names, so it does not compete for a named slot.
export function rank(names, kind, max, extraOther = false) {
  const primary = kind === "country" || kind === "source" ? 2 : 1;
  const compare = (a, b) => b[primary] - a[primary] || b[3 - primary] - a[3 - primary]
    || (a[0] < b[0] ? -1 : Number(a[0] !== b[0]));
  if (names.size <= max + Number(extraOther && names.has("Other"))) return [...names.values()].sort(compare);
  const kept = [], labels = [], rest = ["Other", 0, 0];
  const slots = max - Number(!extraOther) - Number(names.has("Unknown")) - Number(names.has("Typed in or unknown"));
  for (let row of names.values()) {
    if (protectedName(row[0])) { labels.push(row); continue; }
    if (row[0] !== "Other" && (kept.length < slots || compare(row, kept[slots - 1]) < 0)) {
      // Only order the retained names. Most rows in a dense period can go
      // straight into Other without a sort or another pass over the map.
      let lo = 0, hi = kept.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (compare(row, kept[mid]) < 0) hi = mid;
        else lo = mid + 1;
      }
      kept.splice(lo, 0, row);
      if (kept.length <= slots) continue;
      row = kept.pop();
    }
    rest[1] += row[1];
    rest[2] += row[2];
  }
  if (labels.length) { kept.push(...labels); kept.sort(compare); }
  kept.push(rest);
  return kept;
}

export function add(names, name, views, visits) {
  const entry = names.get(name);
  if (entry) { entry[1] += views; entry[2] += visits; }
  else names.set(name, [name, views, visits]);
}

const LIST_LIMIT = 10000;
const rowsOf = (rows, limit) => {
  if (!Array.isArray(rows) || rows.length >= limit) throw new Error("Incomplete analytics response");
  return rows;
};

async function readPeople(gql, accountId, start, end, now) {
  if (Date.parse(start) >= now) return {};
  const until = Math.min(now, Date.parse(end) + DAY);
  const f = `datetime_geq:"${midnight(start)}",datetime_lt:"${new Date(until).toISOString()}",requestHost:"${HOST}"`;
  const dataset = "rumPageloadEventsAdaptiveGroups";
  const lists = Object.entries(KINDS).map(([kind, field]) =>
    `${kind}:${dataset}(limit:${LIST_LIMIT},filter:{${f},bot:0}){count sum{visits} avg{sampleInterval} dimensions{date name:${field}}}`).join(" ");
  const data = await gql(`query($a:string!){viewer{accounts(filter:{accountTag:$a}){
    people:${dataset}(limit:20,filter:{${f},bot:0}){count sum{visits} avg{sampleInterval} dimensions{date}}
    robots:${dataset}(limit:20,filter:{${f},bot:1}){count avg{sampleInterval} dimensions{date}} ${lists}}}}`, { a: accountId });
  const g = data.viewer.accounts[0];
  const dates = datesBetween(start, dateOf(until - 1));
  const days = Object.fromEntries(dates.map(date => [date, { visits: 0, views: 0, robots: 0, rough: false, top: {} }]));
  const seen = new Set();
  function check(r, visits) {
    const date = r?.dimensions?.date;
    if (!Object.hasOwn(days, date) || !count(r.count) || (visits && !count(r.sum?.visits))) {
      throw new Error("Incomplete analytics response");
    }
    if (r.avg?.sampleInterval > 1) days[date].rough = true;
    return date;
  }
  for (const r of rowsOf(g.people, 20)) {
    const date = check(r, true);
    seen.add(date);
    Object.assign(days[date], { visits: r.sum.visits, views: r.count });
  }
  for (const r of rowsOf(g.robots, 20)) {
    const date = check(r, false);
    seen.add(date);
    days[date].robots = r.count;
  }
  for (const kind of KIND_NAMES) {
    const byDate = {};
    for (const r of rowsOf(g[kind], LIST_LIMIT)) {
      const date = check(r, true);
      const name = r.dimensions.name || (kind === "source" ? "Typed in or unknown" : "Unknown");
      if (kind !== "source" || name !== HOST) add(byDate[date] ||= new Map(), name, r.count, r.sum.visits);
    }
    for (const date of dates) days[date].top[kind] = byDate[date] ? rank(byDate[date], kind, 20, true) : [];
  }
  for (const date of dates) if (!seen.has(date) && !recentlyEnded(date, now)) days[date].rough = true;
  return days;
}

async function readZone(gql, zoneId, start, end) {
  const data = await gql(`query($z:string!,$s:Date!,$e:Date!){viewer{zones(filter:{zoneTag:$z}){d:httpRequests1dGroups(limit:20,filter:{date_geq:$s,date_leq:$e}){dimensions{date} uniq{uniques} sum{pageViews requests}}}}}`,
    { z: zoneId, s: start, e: end });
  // An omitted zone day is unknown. Unlike the RUM rows, this dataset does not split by bot or name.
  const days = {};
  for (const r of rowsOf(data.viewer.zones[0].d, 20)) {
    const date = r?.dimensions?.date;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < start || date > end
      || !count(r.uniq?.uniques) || !count(r.sum?.requests)) throw new Error("Incomplete analytics response");
    days[date] = { addresses: r.uniq.uniques, requests: r.sum.requests };
  }
  return days;
}

export async function fetchWindow({ start, end, zone, rum }, { gql, accountId, zoneId, now }) {
  const [people, everything] = await Promise.allSettled([
    rum ? readPeople(gql, accountId, start, end, now) : {}, zone ? readZone(gql, zoneId, start, end) : {}
  ]);
  const failed = [];
  if (people.status === "rejected") failed.push("people");
  if (everything.status === "rejected") failed.push("everything");
  return { people: people.value, everything: everything.value, failed };
}

export const usePeople = (saved, next) => !hasPeople(saved) || (saved.rough && !next.rough);

export async function saveHistory(kv, history, results, now) {
  const last = finalDate(now), writes = [];
  for (const { people, everything } of results) {
    for (const date in people) if (date <= last && usePeople(history[date], people[date])) {
      writes.push(kv.put(keyFor("p", date), JSON.stringify(people[date])));
    }
    for (const date in everything) if (date <= last && !hasZone(history[date])) {
      writes.push(kv.put(keyFor("z", date), JSON.stringify(everything[date])));
    }
  }
  // Wait for the other independent writes even if one rejects.
  if ((await Promise.allSettled(writes)).some(r => r.status === "rejected")) throw new Error("Traffic history write failed");
}

export async function fill({ kv, now = Date.now(), ...analytics }) {
  if (!kv) return;
  const { days: history, reads, unread, failed } = await readHistory(kv, now, 29);
  if (failed) console.warn("Some traffic history could not be read");
  const dates = datesBetween(LAUNCH, finalDate(now));
  const jobs = windows(dates, now, history, { final: true, budget: 30 - reads, unread });
  const results = await Promise.all(jobs.map(job => fetchWindow(job, { ...analytics, now })));
  await saveHistory(kv, history, results, now);
}

export function csvCell(value) {
  if (value == null) return "";
  let text = String(value);
  if (typeof value !== "number" && /^[\s\p{Cc}\p{Cf}]*[=+@＝＋－＠\t\r\n-]/u.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function historyCsv(history) {
  const lines = ["date,visits,pages_viewed,automated_views,internet_addresses,requests,rounded"];
  for (const date of Object.keys(history).sort()) {
    const day = totals(date, history[date]);
    lines.push([date, ...FIELDS.map(k => day[k]), day.rough ? "yes" : ""].map(csvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
