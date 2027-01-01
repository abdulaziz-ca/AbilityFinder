import { DAY, LAUNCH, PEOPLE_SINCE, KIND_NAMES, HOST, dateOf, midnight, datesBetween, finalDate, complete, totals, windows, fetchWindow, usePeople, add, rank } from "./history.js";

export const PERIODS = [7, 30, 90, 365, "all"];

// Walk backwards once, taking a snapshot at each period boundary.
export function topLists(dates, days) {
  const tally = Object.fromEntries(KIND_NAMES.map(k => [k, new Map()]));
  const top = [];
  let age = 0;
  for (const period of PERIODS) {
    for (const end = period === "all" ? dates.length : Math.min(period, dates.length); age < end; age++) {
      const date = dates[dates.length - 1 - age];
      if (date < PEOPLE_SINCE) break;
      const list = days[date]?.top;
      if (list) for (const kind of KIND_NAMES) {
        for (const [name, views, visits] of list[kind] || []) add(tally[kind], name, views, visits);
      }
    }
    for (const kind of KIND_NAMES) for (const [name, views, visits] of rank(tally[kind], kind, 25)) {
      top.push({ period, kind, name, views, visits });
    }
  }
  return top;
}

export async function collect({ gql, accountId, zoneId, history = {}, historyFailed = false, links = null,
  now = Date.now(), backfillBudget = 0, unread, save }) {
  const at = new Date(now).toISOString(), today = dateOf(now), last = finalDate(now);
  const iso = n => new Date(now - n * DAY).toISOString();
  const dates = datesBetween(LAUNCH, today);
  const live = windows(dates, now, history);
  const backfill = backfillBudget ? windows(dates, now, history, { final: true, budget: backfillBudget, unread }) : [];
  const traffic = Promise.all([...live, ...backfill].map(job => fetchWindow(job, { gql, accountId, zoneId, now })));

  const limits = gql(`query($a:string!,$t:Time!,$w:Time!,$m:Time!,$e:Time!,$d:Date!){viewer{accounts(filter:{accountTag:$a}){
    today:workersInvocationsAdaptive(limit:10,filter:{datetime_geq:$t,datetime_leq:$e}){sum{requests}}
    week:workersInvocationsAdaptive(limit:10,filter:{datetime_geq:$w,datetime_leq:$e,scriptName:"abilityfinder"}){sum{errors}}
    ai:aiInferenceAdaptiveGroups(limit:10,filter:{date_geq:$d,date_leq:$d}){sum{totalNeurons}}
    speed:rumWebVitalsEventsAdaptiveGroups(limit:1,filter:{datetime_geq:$m,datetime_leq:$e,requestHost:"${HOST}"}){quantiles{largestContentfulPaintP75}}}}}`,
    { a: accountId, t: midnight(today), w: iso(6), m: iso(29), e: iso(0), d: today }).then(data => {
    const g = data.viewer.accounts[0], load = g.speed[0]?.quantiles.largestContentfulPaintP75;
    return { requests: g.today[0]?.sum.requests ?? 0, errors: g.week[0]?.sum.errors ?? 0, ai: Math.round(g.ai[0]?.sum.totalNeurons ?? 0), load: load ? load / 1e6 : null };
  });

  const [results, [limit]] = await Promise.all([traffic, Promise.allSettled([limits])]);
  const errors = new Set(results.flatMap(r => r.failed));
  if (limit.status === "rejected") errors.add("limits");
  if (historyFailed) errors.add("history");
  const failed = ["people", "everything", "limits", "history"].filter(k => errors.has(k));
  const values = {};
  const saved = { days: 0, from: null, to: null, missing: 0 };
  if (backfill.length) save?.(results.slice(live.length));
  for (const { people, everything } of results) {
    for (const date in people) if (usePeople(history[date], people[date])) values[date] = { ...values[date], ...people[date] };
    for (const date in everything) values[date] = { ...values[date], ...everything[date] };
  }
  const days = dates.map(date => {
    const stored = history[date];
    if (date <= last) {
      if (complete(date, stored)) {
        saved.days++;
        saved.from ??= date;
        saved.to = date;
      } else saved.missing++;
      if (stored) values[date] = values[date] ? { ...stored, ...values[date] } : stored;
    }
    return totals(date, values[date]);
  });
  return { at, launch: LAUNCH, peopleSince: PEOPLE_SINCE, failed, days, top: topLists(dates, values), limits: limit.value ?? null, links: linkSummary(links), saved };
}

function linkSummary(report) {
  if (!report || !Number.isFinite(report.total)) return null;
  const refused = (report.broken || []).filter(x => [401, 403, 429].includes(x.status)).length;
  return { total: report.total, checked: report.coverage?.linksWithARecordedResult ?? null, broken: Math.max(0, (report.brokenCount || 0) - refused), refused };
}
