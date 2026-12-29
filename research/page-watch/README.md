# Official page watch

The link monitor only sees broken links. This check flags when the **text** of an
official page we rely on changes. It never edits facts in public/ and never writes
a "verified" date.

**Same means the page has not changed since its first check. It does not mean our
record is right.**

## Commands (from the repository root)

1. `npm run watch:pages` checks every page. It takes about 4 to 5 minutes.
2. `npm run watch:pages -- --only <benefit-id|host>[,...]` checks some pages.
3. `npm run watch:pages -- --accept <url|benefit-id>[,...]` after you have reviewed
   a change. It uses what the last run saw and fetches nothing. There is no
   accept-all. A benefit id accepts every open change on its pages, including
   pages other benefits also use.
4. `--dry-run` writes nothing.

Exit code: 0 done (changes included), 1 crash, 2 bad options.

## Files

- `REPORT.md`: changed pages (facts first), blocked, thin and error pages. It quotes
  official pages, so it is not committed.
- `baseline.json`: committed. Hashes and facts (amounts, percentages, dates, phone
  numbers) only. No page text.
- `text/`: local page text, not committed. Without it, removed lines show only as a count.

A change stays in the report until you accept it, or the page goes back.

## Results

- **blocked**: 403, 429, 503 or a bot check. Not retried. Check these by hand in a browser.
- **thin**: under 200 characters of text, often a page built by JavaScript.
- **error**: anything else.

None of these change the stored baseline or clear an open change.

## Fetching

Plain GET with our own User-Agent. One request at a time per host, at least 1 second
apart, up to 10 hosts at once. www.canada.ca has the most pages and sets the run time.
PDF text needs `pdftotext`; without it only the file bytes are compared.

## Limits

- A new difference is fetched twice. Lines that differ between the two fetches are
  ignored from then on. If a site shows old and new copies at once, a real change
  could be ignored. Look for `unstable` in baseline.json.
- Text that a page loads with JavaScript is not seen.
