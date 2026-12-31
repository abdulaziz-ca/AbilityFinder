# Private traffic page

A password-protected page with the site's traffic, at https://traffic.abilityfinder.ca once it is set up.
It is a separate Cloudflare Worker, so it cannot break the public site, and the site's release does not touch it.
It reads Cloudflare Web Analytics when the owner opens it. It adds no tracking and stores no visitor data.

## Publish

First time (the two IDs are kept after that):

    npx wrangler deploy -c dashboard/wrangler.jsonc --var ACCOUNT_ID:<id> --var ZONE_ID:<id>

Later: `npx wrangler deploy -c dashboard/wrangler.jsonc`

## Secrets, set by the owner in Cloudflare (Workers > abilityfinder-traffic > Settings > Variables and Secrets)

- `ANALYTICS_TOKEN`: an API token with only Account Analytics: Read and Zone Analytics: Read.
- `DASH_PASSWORD`: at least 12 characters. Changing it signs every device out.

Until both are set, the page shows a sign-in screen and no numbers.
Sign-in is limited to 5 tries a minute per address in each Cloudflare location. A device stays signed in for 90 days after its last visit.

Tests: `node --test test/traffic-dashboard.test.js`
