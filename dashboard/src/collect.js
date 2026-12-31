// Reads the traffic numbers from Cloudflare. No visitor data is stored here.
const DAY = 864e5;
export const PERIODS = [7, 30, 90];
// Cloudflare rounds long ranges to tens, so ask for a week or less at a time.
// The breaks at 7 and 30 days let the same answers add up to every period.
export const WINDOWS = [[0, 6], [7, 13], [14, 20], [21, 27], [28, 29], [30, 36], [37, 43], [44, 50], [51, 57], [58, 64], [65, 71], [72, 78], [79, 85], [86, 89]];
const KINDS = { page: "requestPath", country: "countryName", device: "deviceType", browser: "userAgentBrowser", source: "refererHost" };
const HOST = "abilityfinder.ca";

export async function collect({ gql, accountId, zoneId, links = null, now = Date.now() }) {
  const iso = n => new Date(now - n * DAY).toISOString();
  const date = n => iso(n).slice(0, 10);
  const midnight = n => date(n) + "T00:00:00Z";
  const days = Array.from({ length: 90 }, (_, i) => ({ date: date(89 - i), ago: 89 - i, visits: 0, views: 0, robots: 0, rounded: false, addresses: 0 }));
  const byDate = Object.fromEntries(days.map(d => [d.date, d]));
  const tally = {};

  const people = Promise.all(WINDOWS.map(async ([newest, oldest]) => {
    const f = `datetime_geq:"${midnight(oldest)}",datetime_lt:"${newest ? midnight(newest - 1) : iso(0)}",requestHost:"${HOST}"`;
    const lists = Object.entries(KINDS).map(([kind, field]) =>
      `${kind}:rumPageloadEventsAdaptiveGroups(limit:200,filter:{${f},bot:0},orderBy:[count_DESC]){count sum{visits} dimensions{name:${field}}}`).join(" ");
    const data = await gql(`query($a:string!){viewer{accounts(filter:{accountTag:$a}){
      people:rumPageloadEventsAdaptiveGroups(limit:20,filter:{${f},bot:0}){count sum{visits} avg{sampleInterval} dimensions{date}}
      robots:rumPageloadEventsAdaptiveGroups(limit:20,filter:{${f},bot:1}){count dimensions{date}} ${lists}}}}`, { a: accountId });
    const { people, robots, ...rest } = data.viewer.accounts[0];
    for (const row of people) {
      const d = byDate[row.dimensions.date];
      if (d) Object.assign(d, { visits: row.sum.visits, views: row.count, rounded: row.avg.sampleInterval > 1 });
    }
    for (const row of robots) if (byDate[row.dimensions.date]) byDate[row.dimensions.date].robots = row.count;
    for (const [kind, rows] of Object.entries(rest)) for (const row of rows) {
      const name = row.dimensions.name || (kind === "source" ? "Typed in or unknown" : "Unknown");
      if (kind === "source" && name === HOST) continue; // moving around inside the site
      for (const period of PERIODS) if (oldest < period) {
        const t = (tally[`${period}|${kind}|${name}`] ||= { period, kind, name, views: 0, visits: 0 });
        t.views += row.count;
        t.visits += row.sum.visits;
      }
    }
  }));

  const everything = gql(`query($z:string!,$s:Date!,$e:Date!){viewer{zones(filter:{zoneTag:$z}){d:httpRequests1dGroups(limit:200,filter:{date_geq:$s,date_leq:$e}){dimensions{date} uniq{uniques}}}}}`,
    { z: zoneId, s: date(89), e: date(0) }).then(data => {
    for (const row of data.viewer.zones[0].d) if (byDate[row.dimensions.date]) byDate[row.dimensions.date].addresses = row.uniq.uniques;
  });

  const limits = gql(`query($a:string!,$t:Time!,$w:Time!,$m:Time!,$e:Time!,$d:Date!){viewer{accounts(filter:{accountTag:$a}){
    today:workersInvocationsAdaptive(limit:10,filter:{datetime_geq:$t,datetime_leq:$e}){sum{requests}}
    week:workersInvocationsAdaptive(limit:10,filter:{datetime_geq:$w,datetime_leq:$e,scriptName:"abilityfinder"}){sum{errors}}
    ai:aiInferenceAdaptiveGroups(limit:10,filter:{date_geq:$d,date_leq:$d}){sum{totalNeurons}}
    speed:rumWebVitalsEventsAdaptiveGroups(limit:1,filter:{datetime_geq:$m,datetime_leq:$e,requestHost:"${HOST}"}){quantiles{largestContentfulPaintP75}}}}}`,
    { a: accountId, t: midnight(0), w: iso(6), m: iso(29), e: iso(0), d: date(0) }).then(data => {
    const g = data.viewer.accounts[0], load = g.speed[0]?.quantiles.largestContentfulPaintP75;
    return { requests: g.today[0]?.sum.requests ?? 0, errors: g.week[0]?.sum.errors ?? 0, ai: Math.round(g.ai[0]?.sum.totalNeurons ?? 0), load: load ? load / 1e6 : null };
  });

  // One part failing must not blank the rest, and must never show as a zero.
  const parts = { people, everything, limits };
  const settled = await Promise.allSettled(Object.values(parts));
  const failed = Object.keys(parts).filter((_, i) => settled[i].status === "rejected");
  const seen = {};
  const top = Object.values(tally).sort((a, b) => b.views - a.views || b.visits - a.visits)
    .filter(r => (seen[r.period + r.kind] = (seen[r.period + r.kind] || 0) + 1) <= 25);
  return { at: new Date(now).toISOString(), failed, days, top, limits: settled[2].value ?? null, links: linkSummary(links) };
}

function linkSummary(report) {
  if (!report || !Number.isFinite(report.total)) return null;
  const refused = (report.broken || []).filter(x => [401, 403, 429].includes(x.status)).length;
  return { total: report.total, checked: report.coverage?.linksWithARecordedResult ?? null, broken: Math.max(0, (report.brokenCount || 0) - refused), refused };
}
