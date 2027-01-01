# Private traffic page

A password-protected page with the site's traffic, at https://traffic.abilityfinder.ca once it is set up.
It is a separate Cloudflare Worker, so it cannot break the public site, and the site's release does not touch it.
It adds no tracking and keeps only UTC daily totals and grouped counts by page, country, device, browser, and referring host. It never stores a visitor record, address, or identifier. The internet address column counts distinct addresses; it does not list them.

## Traffic history

The Worker saves a UTC day once it has been over for at least 24 hours. Each day has separate zone and people keys, such as `traffic:z:2026-10-21` and `traffic:p:2026-10-21`. The keys do not expire. They live in the `HISTORY` binding, in the same Cloudflare Workers KV namespace as `LINK_HEALTH`. Reads use batches of up to 100 keys. A damaged value is skipped without hiding other days or the other part of the same day. It is reported as a `history` failure and can be repaired by a successful fetch while Cloudflare still has that day.

The daily job at 03:17 UTC prioritizes saving recent people counts before they age out of the exact dataset. Opening the signed-in dashboard also fills gaps, with writes at most once an hour per Worker isolate. The live read and backfill share a budget of 30 outside calls, plus up to 200 KV writes. A missing zone row is not treated as zero, and a gap or failed window does not prevent other windows from being saved.

Traffic history starts on July 14, 2026. People and automated-view counts start on October 20, 2026. Unknown counts are shown as `null`, not zero. Each `/api/numbers` day has a `rough` flag. It is true when Cloudflare sampled any people or automated-view row, or returned no people or automated-view rows more than seven days after the day ended. It is false when people counts are unavailable. An exact result can replace a saved rough result, but a rough result cannot replace an exact result the Worker has read. KV is eventually consistent and has no conditional writes, so concurrent Workers with stale reads can still race on the same part. That cannot erase another day or the other part. The daily job is what keeps exact counts before older results start being rounded.

In `/api/numbers`, `saved.days`, `saved.from`, and `saved.to` describe final days with a saved zone part and, from October 20, 2026, a saved people part. `saved.missing` counts final days without all expected parts, including days Cloudflare no longer has. Newly fetched counts may be visible before the write is visible in KV. Unfinished days do not count toward saved history. Daily lists keep up to 20 names per kind plus `Other`. `Unknown` and `Typed in or unknown` are kept separately. Pages, devices, and browsers rank by views. Sources and countries rank by visits.

To download the saved totals, sign in at https://traffic.abilityfinder.ca and open https://traffic.abilityfinder.ca/api/export. The CSV has one row per day with any saved part. Unknown counts are empty cells. The final `rounded` column says `yes` for rough days and is otherwise empty.

## Publish

First time (the two IDs are kept after that):

    npx wrangler deploy -c dashboard/wrangler.jsonc --var ACCOUNT_ID:<id> --var ZONE_ID:<id>

Later: `npx wrangler deploy -c dashboard/wrangler.jsonc`

## Secrets, set by the owner in Cloudflare (Workers > abilityfinder-traffic > Settings > Variables and Secrets)

- `ANALYTICS_TOKEN`: an API token with only Account Analytics: Read and Zone Analytics: Read.
- `DASH_PASSWORD`: at least 12 characters. Changing it signs every device out.

Until both are set, the page shows a sign-in screen and no numbers.
Sign-in is limited to 5 tries a minute per address in each Cloudflare location. Each device signs in again about twice a year. Its cookie expires 180 days after sign-in, and visiting the dashboard does not extend it.

Tests: `node --test test/traffic-dashboard.test.js`
