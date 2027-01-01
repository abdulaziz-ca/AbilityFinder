# Share pack: facts and sources

Read 2026-12-31. Page: `public/sharePack.js` (/share, /fr/partager).

| Fact on the page | Source | Supporting extract | Read |
| --- | --- | --- | --- |
| 2-1-1 is free and confidential, and points people to services | https://211.ca/ | "the free and confidential service"; "211 connects people to the right information and services" | 2026-12-31 |
| Call 2-1-1 | https://211.ca/ | "Call 2-1-1 to connect with your local 211 provider." | 2026-12-31 |
| Same, in French | https://211.ca/fr/ | « Le service gratuit et confidentiel »; « Composez le 2-1-1 pour communiquer avec votre fournisseur 211 local. » | 2026-12-31 |
| Free, independent, no account, not a government service, the program decides | `public/sitePages.js`, About | "It is not a government service."; "The program decides." | 2026-12-31 |
| The questions do not ask for a name | `public/i18n.js`, `pro.use.1` | "does not ask for a name" | 2026-12-31 |
| Linking needs no permission; guides have stable addresses | `public/sitePages.js`, Contact; `public/i18n.js`, `pro.link.p` | "You can link to AbilityFinder without asking."; "Program guides also have stable pages" | 2026-12-31 |
| Embed code; the card asks one question and is in English only | `public/app.js`, `renderProfessionals`; `public/embed.html` | "private, one-question AbilityFinder card"; `<html lang="en">`, no French version | 2026-12-31 |
| Many guides are in English | `public/i18n.js`, `access.limits.3` (French) | « De nombreux guides sont en anglais. » | 2026-12-31 |
| The assistant and the feedback form send what is typed | `public/sitePages.js`, Privacy | "Two optional ways information leaves your browser" | 2026-12-31 |
| Start over, or the site name in the app, clears answers, tracked applications, renewals, ticks and the letter draft in that tab | `public/app.js`, `#restart` and `#brandHome` handlers | "This clears your answers and tracked progress on this device. It clears letter drafts in this tab too." | 2026-12-31 |

## Notes

- Conflict: the English 2-1-1 page says 24 hours a day "in most of Canada"; the French page says « en tout temps ». The sheet gives no hours.
- Start over does not reset the program-list search or filters (`browseQuery`, `browseDis` and others are saved and are not in the handlers). The page therefore also tells people to clear the site's data in the browser.
- Counts come only from the caller (`stats`). The sheet has no counts, so a printed copy does not go stale.

## QR code

- Encodes exactly `https://abilityfinder.ca/`. Version 2, error correction M, 25 modules, quiet zone of 4 modules.
- One file serves both languages: the site has one home address, and French is chosen on the page. The French sheet says how.
- Printed at 50 mm with the quiet zone; the code itself is about 38 mm.
- Checked by rasterizing the SVG with Quick Look and decoding it with Apple Vision and Core Image. Both returned the exact address.
