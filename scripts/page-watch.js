#!/usr/bin/env node
'use strict';
/**
 * Flags when the TEXT of an official page AbilityFinder relies on changes.
 * The link monitor only sees broken links. This tool never edits facts in public/
 * and never writes a "verified" date. See research/page-watch/README.md.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const USER_AGENT = 'AbilityFinder-reverify/1.0 (+https://abilityfinder.ca)';
const TIMEOUT_MS = 20000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const HOST_GAP_MS = 1000;
const PARALLEL_HOSTS = 10;
const THIN_CHARS = 200;
const USAGE = 'Usage: node scripts/page-watch.js [--only <benefit-id|host>[,...]] [--accept <url|benefit-id>[,...]] [--dry-run]';

const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const lineHash = line => sha(line).slice(0, 12);
const stripFragment = url => url.split('#')[0];
const unique = list => [...new Set(list)].sort();

/* ---------- URL list ---------- */

function loadData(rootDir) {
  const context = vm.createContext({ window: {}, document: {}, console });
  vm.runInContext(fs.readFileSync(path.join(rootDir, 'public/data.js'), 'utf8') +
    ';globalThis.catalogue = { benefits: BENEFITS, dates: typeof BENEFIT_VERIFIED !== "undefined" ? BENEFIT_VERIFIED : {},' +
    ' meta: typeof BENEFIT_META !== "undefined" ? BENEFIT_META : {} };', context);
  return context.catalogue;
}

function walkStrings(value, visit, seen = new Set()) {
  if (typeof value === 'string') visit(value);
  else if (value && typeof value === 'object' && !seen.has(value)) {
    seen.add(value);
    for (const item of Object.values(value)) walkStrings(item, visit, seen);
  }
}

/** Every official URL the site relies on: Map url -> { ids, labels }, plus verified dates. */
function collectUrls({ rootDir = ROOT } = {}) {
  const urls = new Map();
  const add = (raw, { id, label } = {}) => {
    if (typeof raw !== 'string' || !/^https?:\/\//i.test(raw)) return;
    const url = stripFragment(raw.trim());
    let host;
    try { host = new URL(url).hostname; } catch { return; }
    if (/(^|\.)abilityfinder\.ca$/i.test(host)) return;
    if (!urls.has(url)) urls.set(url, { ids: new Set(), labels: new Set() });
    if (id) urls.get(url).ids.add(id);
    if (label) urls.get(url).labels.add(label);
  };

  const linksFile = fs.readFileSync(path.join(rootDir, 'src/links.js'), 'utf8');
  const start = linksFile.indexOf('[', linksFile.indexOf('export const LINKS'));
  const links = JSON.parse(linksFile.slice(start, linksFile.indexOf('\n];', start) + 2));
  for (const link of links) add(link.url, { label: link.label });

  const data = loadData(rootDir);
  const appFile = path.join(rootDir, 'public/app.js');
  const month = fs.existsSync(appFile)
    ? fs.readFileSync(appFile, 'utf8').match(/const\s+DATA_VERIFIED_MONTH\s*=\s*["'](\d{4}-\d{2})["']/)?.[1] : null;
  const verified = {};
  for (const benefit of data.benefits) {
    verified[benefit.id] = data.dates[benefit.id] || month || null;
    for (const field of [benefit.applyUrl, benefit.source]) {
      // Same rule as link-sources.js: a function is never evaluated, only its staticUrl is used.
      const value = typeof field === 'function' ? field.staticUrl : field;
      // Only add ids to URLs the site publishes; links.js leaves switched-off provinces out.
      if (typeof value === 'string' && urls.has(stripFragment(value))) add(value, { id: benefit.id });
    }
    for (const item of benefit.detail?.aboutList?.items || []) {
      for (const match of String(item).matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["']/gi)) {
        if (urls.has(stripFragment(match[1]))) add(match[1], { id: benefit.id });
      }
    }
  }
  for (const [id, meta] of Object.entries(data.meta)) walkStrings(meta, value => add(value, { id, label: 'data.js BENEFIT_META' }));

  const topicsFile = path.join(rootDir, 'public/topics.js');
  if (fs.existsSync(topicsFile)) {
    const { TOPICS } = require(path.resolve(topicsFile));
    for (const topic of TOPICS) walkStrings(topic, value => add(value, { label: `topic:${topic.id}` }));
  }
  const helpFile = path.join(rootDir, 'public/freeHelp.js');
  if (fs.existsSync(helpFile)) {
    for (const match of fs.readFileSync(helpFile, 'utf8').matchAll(/["'`](https?:\/\/[^"'`\s$\\]+)["'`]/g)) add(match[1], { label: 'file:freeHelp.js' });
  }
  return { urls, verified };
}

/* ---------- Text extraction ---------- */

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ensp: ' ', emsp: ' ', thinsp: ' ', shy: '', zwnj: '', zwj: '',
  ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', middot: '·', bull: '•',
  deg: '°', copy: '©', reg: '®', trade: '™', cent: '¢', pound: '£', euro: '€', frac12: '½', frac14: '¼', times: '×', sect: '§', para: '¶', dollar: '$', percnt: '%', plus: '+',
  agrave: 'à', aacute: 'á', acirc: 'â', auml: 'ä', ccedil: 'ç', egrave: 'è', eacute: 'é', ecirc: 'ê', euml: 'ë', iacute: 'í', icirc: 'î', iuml: 'ï',
  ntilde: 'ñ', oacute: 'ó', ocirc: 'ô', ouml: 'ö', ugrave: 'ù', uacute: 'ú', ucirc: 'û', uuml: 'ü', oelig: 'œ', aelig: 'æ',
  Agrave: 'À', Acirc: 'Â', Ccedil: 'Ç', Egrave: 'È', Eacute: 'É', Ecirc: 'Ê', Icirc: 'Î', Ocirc: 'Ô', Ugrave: 'Ù', Ucirc: 'Û', OElig: 'Œ',
};
const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

function decodeEntities(text) {
  return text.replace(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (whole, name) => {
    if (name[0] !== '#') return Object.hasOwn(NAMED, name) ? NAMED[name] : whole;
    let code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    if (code >= 128 && code <= 159) return CP1252[code - 128];
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const RAW = new Set(['script', 'style', 'textarea', 'title', 'noscript', 'template', 'svg']);
const DROP = new Set('script style noscript template svg nav header footer aside input select textarea button option optgroup datalist title head iframe'.split(' '));
const DROP_ROLES = new Set(['navigation', 'banner', 'contentinfo', 'complementary']);
const BLOCK = new Set('address article blockquote br caption dd details dialog div dl dt fieldset figcaption figure form h1 h2 h3 h4 h5 h6 hr legend li main ol p pre section summary table tbody tfoot thead tr ul body'.split(' '));

/** A small tokenizer that builds a tree, so nested tags of one name close correctly. */
function parseHtml(html) {
  const root = { name: '#root', attrs: '', children: [] };
  const stack = [root];
  const token = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\?[^>]*>|<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  let last = 0, match;
  const text = end => { if (end > last) stack.at(-1).children.push(html.slice(last, end)); };
  while ((match = token.exec(html))) {
    text(match.index);
    last = token.lastIndex;
    if (!match[2]) continue;
    const name = match[2].toLowerCase(), attrs = match[3] || '';
    if (match[1]) {
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].name === name) { stack.length = i; break; }
      continue;
    }
    const node = { name, attrs, children: [] };
    stack.at(-1).children.push(node);
    if (VOID.has(name) || /\/\s*$/.test(attrs)) continue;
    if (RAW.has(name)) {
      // Raw content is dropped anyway: jump to the matching close tag (svg and template may nest).
      const close = new RegExp(`<(/?)${name}(?=[\\s/>])[^>]*>`, 'gi');
      close.lastIndex = last;
      let depth = 1, found;
      while (depth && (found = close.exec(html))) {
        if (found[1]) depth--;
        else if ((name === 'svg' || name === 'template') && !found[0].endsWith('/>')) depth++;
      }
      last = token.lastIndex = depth ? html.length : close.lastIndex;
      continue;
    }
    stack.push(node);
  }
  text(html.length);
  return root;
}

const roleOf = node => node.attrs.match(/(?:^|\s)role\s*=\s*["']?([a-zA-Z]+)/)?.[1]?.toLowerCase();

function findAll(node, test, found = []) {
  for (const child of node.children) {
    if (typeof child === 'string' || DROP.has(child.name)) continue;
    if (test(child)) found.push(child);
    else findAll(child, test, found);
  }
  return found;
}

function render(node, out, legacy = false, inHeading = false) {
  // A term can own several definitions. Keep each pair on one line so
  // multiset comparison ignores group order but catches reassigned values.
  let terms = [], hadValue = false;
  const inline = child => {
    const parts = [];
    render(child, parts, false, inHeading);
    return parts.join('').replace(/\0h[1-6]/g, '').replace(/\s+/g, ' ').trim();
  };
  for (const child of node.children) {
    if (typeof child === 'string') {
      out.push(node.name === 'pre' ? child : child.replace(/\s+/g, ' '));
      continue;
    }
    const label = !legacy && inHeading && child.name === 'button';
    if ((!label && DROP.has(child.name)) || DROP_ROLES.has(roleOf(child))) continue;
    if (!legacy && child.name === 'dt') {
      if (hadValue) terms = [];
      hadValue = false;
      terms.push(inline(child));
    }
    if (!legacy && child.name === 'dd' && terms.length) {
      hadValue = true;
      const term = terms.join(' / ').replace(/:$/, '');
      const value = inline(child);
      // Keep volatile date metadata in the two-line form cleanLines recognises.
      if (DATE_LABEL.test(term) && TIMESTAMP.test(value)) out.push('\n', value, '\n');
      else out.push('\n', term, ': ', value, '\n');
      continue;
    }
    if (!legacy && child.name === 'tr') {
      const cells = child.children.filter(c => c.name === 'td' || c.name === 'th');
      // Many pages label rows with plain cells. Tables used for page layout are left alone:
      // they hold headings, lists or other tables, or a long first cell.
      const plain = cells.length > 1 && cells.every(c => c.name === 'td') && inline(cells[0]) && inline(cells[0]).length <= 120
        && !findAll(child, n => /^(table|ul|ol|dl|h[1-6])$/.test(n.name)).length;
      if (plain || cells.length > 1 && cells[0].name === 'th' && cells.slice(1).every(c => c.name === 'td')) {
        // Preserve column order and flatten nested paragraphs within each cell.
        out.push('\n', cells.map(inline).join(' '), '\n');
        continue;
      }
    }
    const block = BLOCK.has(child.name);
    if (block) out.push('\n');
    if (/^h[1-6]$/.test(child.name)) out.push(`\0${child.name}\n`);
    if (child.name === 'td' || child.name === 'th') out.push(' ');
    render(child, out, legacy, inHeading || /^h[1-6]$/.test(child.name));
    if (child.name === 'td' || child.name === 'th') out.push(' ');
    if (block) out.push('\n');
  }
}

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const KEEP = /\$|%|\bdeadline\b|\bapply by\b|\bdue (date|by)\b|date limite|au plus tard|avant le|échéance/i;
const DATE_LABEL = /^(?:(?:this )?(?:(?:web ?)?page |content |site )?(?:was )?(?:last )?(?:date )?(?:updated|modified|reviewed|revised)(?: on| date)?|date de modification|(?:cette page a été |page )?(?:dernière (?:mise à jour|modification|révision)|mise à jour|mis à jour|modifiée?|révisée?)(?: le)?)(?: *: *| |$)/i;
const VOLATILE = [
  /^(©|\(c\)\s|copyright\b).*/i,
  /^.{0,60}(©|copyright)\s*(\(c\))?\s*(19|20)\d\d\b.*/i,
  /^.{0,80}(all rights reserved|tous droits réservés)\.?$/i,
];

function todayForms(now) {
  const date = new Date(now);
  const y = date.getFullYear(), m = date.getMonth(), d = date.getDate();
  const pad = n => String(n).padStart(2, '0');
  return [`${MONTHS_EN[m]} ${d}, ${y}`, `${d} ${MONTHS_EN[m]} ${y}`, `${d} ${MONTHS_FR[m]} ${y}`, `${d}${d === 1 ? 'er' : ''} ${MONTHS_FR[m]} ${y}`,
    `${y}-${pad(m + 1)}-${pad(d)}`].map(s => s.toLowerCase());
}


/** Normalise lines and drop the ones that change on their own. */
function cleanLines(text, now = Date.now(), headings = {}) {
  const lines = text.normalize('NFC').split('\n')
    .map(line => line.replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim())
    .filter(line => /[\p{L}\p{N}]/u.test(line));
  const today = todayForms(now);
  const kept = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\0h[1-6]$/.test(line)) {
      headings[kept.length] = Number(line[2]);
      continue;
    }
    if (!KEEP.test(line) && line.length <= 140) {
      const label = line.match(DATE_LABEL);
      if (label) {
        const value = line.slice(label[0].length);
        if (TIMESTAMP.test(value)) continue;
        if (!value && TIMESTAMP.test(lines[i + 1] || '')) { i++; continue; }
      }
      if (VOLATILE.some(pattern => pattern.test(line))) continue;
      const bare = line.toLowerCase().replace(/^(today( is|'s date)?|aujourd['’]hui)\s*:?\s*/, '')
        .replace(/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche),? (le )?/, '').replace(/\.$/, '');
      if (today.includes(bare)) continue;
    }
    kept.push(line);
  }
  return kept;
}

// web2.gov.mb.ca drops an empty trap link at random places, even inside tags and words.
const TRAP_LINK = /<a href="\/40x[^"<>]*">\s*<\/a>/g;

function extractLines(html, now = Date.now(), page = {}) {
  const tree = parseHtml(html.replace(TRAP_LINK, ''));
  let roots = findAll(tree, n => n.name === 'main' || roleOf(n) === 'main');
  const read = nodes => {
    const out = [];
    for (const n of nodes) { render(n, out, page.legacy); out.push('\n'); }
    page.headings = {};
    return cleanLines(decodeEntities(out.join('')), now, page.headings);
  };
  if (roots.length) {
    const lines = read(roots);
    // Some sites ship an empty <main> and put the text elsewhere.
    if (lines.join(' ').length >= THIN_CHARS) return lines;
  }
  roots = findAll(tree, n => n.name === 'article');
  if (roots.length) {
    const lines = read(roots);
    if (lines.join(' ').length >= THIN_CHARS) return lines;
  }
  roots = findAll(tree, n => n.name === 'body');
  return read(roots.length ? roots : [tree]);
}

/* ---------- Facts and keywords ---------- */

const MONTH_ANY = `(?:${MONTHS_EN.join('|')}|(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\\.?|${MONTHS_FR.join('|')})`;
const DATE = String.raw`(?:\d{4}-\d{2}-\d{2}|\d{1,2}(?:er)? ${MONTH_ANY} \d{4}|${MONTH_ANY} (?:\d{1,2},? )?\d{4})`;
const TIME = String.raw`\d{1,2}:\d{2}(?::\d{2})?(?: ?[ap]\.?m\.?)?(?:Z| UTC)?`;
const TIMESTAMP = new RegExp(`^(?:${DATE}(?:(?:T| | at )${TIME})?|${TIME})\\.?$`, 'i');
const FACT_PATTERNS = [
  [/\$ ?\d{1,3}(?:,\d{3})+(?:\.\d+)?(?: ?(?:million|billion))?|\$ ?\d+(?:\.\d+)?(?: ?(?:million|billion))?/g, v => v.replace(/\$ /, '$')],
  [/(?<![\d$.,])\d{1,3}(?: \d{3})*(?:,\d{1,2})? ?\$(?! ?\d)/g, v => v.replace(/ ?\$$/, ' $')],
  [/(?<![\d.,])\d+(?:[.,]\d+)? ?%/g, v => v.replace(' ', '')],
  [new RegExp(`(?<![\\p{L}\\d])${MONTH_ANY} \\d{1,2}(?:st|nd|rd|th)?(?!\\d)(?:,? (?:19|20)\\d\\d)?`, 'gu'), v => v.replace(',', '')],
  [new RegExp(`(?<![\\p{L}\\d])\\d{1,2}(?:er)? ${MONTH_ANY}(?: (?:19|20)\\d\\d)?(?![\\p{L}\\d])`, 'gu'), v => v],
  [new RegExp(`(?<![\\p{L}\\d] |[\\p{L}\\d])${MONTH_ANY} (?:19|20)\\d\\d(?!\\d)`, 'gu'), v => v],
  [/(?<![\d-])(?:19|20)\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?![\d-])/g, v => v],
  [/(?<![\d-])(?:\+?1[-. ])?(?:\(\d{3}\) ?|\d{3}[-. ])\d{3}[-. ]\d{4}(?![\d-])/g,
    v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3')],
];

function extractFacts(lines) {
  const facts = [];
  for (const line of lines) for (const [pattern, tidy] of FACT_PATTERNS) for (const match of line.matchAll(pattern)) facts.push(tidy(match[0]));
  return unique(facts);
}

const KEYWORDS = /\$|%|eligib|admissib|qualif|\bapply|application|\bdemande|deadline|date limite|échéance|au plus tard|amount|montant|\bincome|revenu|maximum|minimum|\bmust\b|\bdoit\b|\bfees?\b|\bfrais\b|payment|paiement|prestation/i;

/* ---------- Fetching ---------- */

const CHALLENGE = /captcha|are you (a )?(human|robot)|verify(ing)? (that )?you('| a)re (a )?human|verifying you are human|checking your browser|just a moment\.\.\.|attention required|access (to this page has been )?denied|request unsuccessful|incapsula|radware|bot manager|pardon our interruption|the requested url was rejected|unusual traffic|enable javascript|javascript (is )?(required|disabled)|activer javascript|vérifiez que vous êtes (un )?humain/i;

function decodeBody(bytes, contentType) {
  const declared = contentType.match(/charset=["']?([\w-]+)/i)?.[1] ||
    bytes.subarray(0, 4096).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  try { if (declared) return new TextDecoder(declared).decode(bytes); } catch { /* unknown charset name */ }
  const utf8 = bytes.toString('utf8');
  return utf8.includes('\ufffd') ? new TextDecoder('windows-1252').decode(bytes) : utf8;
}

/** Resolves to text, or null when pdftotext is not installed. */
function pdfToText(bytes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-watch-'));
  const file = path.join(dir, 'page.pdf');
  fs.writeFileSync(file, bytes);
  return new Promise((resolve, reject) => {
    execFile('pdftotext', ['-enc', 'UTF-8', file, '-'], { maxBuffer: 20 * MAX_BYTES, timeout: 60000 }, (error, stdout) => {
      fs.rmSync(dir, { recursive: true, force: true });
      if (!error) resolve(stdout);
      else if (error.code === 'ENOENT') resolve(null);
      else reject(new Error('pdftotext could not read the PDF'));
    });
  });
}

function createThrottle({ now, sleep }) {
  const hosts = new Map();
  return (host, task) => {
    const state = hosts.get(host) || { chain: Promise.resolve(), last: -Infinity, limited: false };
    hosts.set(host, state);
    const run = state.chain.then(async () => {
      const wait = state.last + HOST_GAP_MS - now();
      if (wait > 0) await sleep(wait);
      try { return await task(state); } finally { state.last = now(); }
    });
    state.chain = run.catch(() => {});
    return run;
  };
}

async function readCapped(response) {
  const declared = Number(response.headers.get('content-length'));
  if (declared > MAX_BYTES) { response.body?.cancel().catch(() => {}); throw new Error('body over 5 MB'); }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body || []) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('body over 5 MB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const failure = (status, reason) => ({ status, reason });

/** One plain GET (plus redirects). Never retried. Returns ok | blocked | thin | error. */
async function fetchPage(url, { fetch, throttle, now, pdfText, migrate }) {
  let current = url;
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const target = new URL(current);
      if (!/^https?:$/.test(target.protocol)) return failure('error', 'redirect to a non-http address');
      if (/perfdrive\.com$|captcha/i.test(target.hostname)) return failure('blocked', 'sent to a bot check');
      const step = await throttle(target.hostname, async host => {
        if (host.limited) return failure('blocked', 'not asked: this host answered 429 earlier in the run');
        const response = await fetch(current, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': USER_AGENT } });
        const status = response.status;
        // Not awaited: throwing a body away must never hold up the run.
        const drop = result => { response.body?.cancel().catch(() => {}); return result; };
        if (status === 429) host.limited = true;
        if ([403, 429, 503].includes(status)) return drop(failure('blocked', `status ${status}`));
        if (response.headers.get('x-amzn-waf-action') || response.headers.get('cf-mitigated')) return drop(failure('blocked', `bot check (status ${status})`));
        if ([301, 302, 303, 307, 308].includes(status)) {
          const location = response.headers.get('location');
          return drop(location ? { redirect: new URL(location, current).href } : failure('error', `status ${status} with no location`));
        }
        if (status !== 200) return drop(failure('error', `status ${status}`));
        return { bytes: await readCapped(response), contentType: (response.headers.get('content-type') || '').split('\n')[0] };
      });
      if (step.redirect) { current = step.redirect; continue; }
      if (step.status) return step;
      return await readPage(url, current, step, { now, pdfText, migrate });
    }
    return failure('error', 'too many redirects');
  } catch (error) {
    const reason = error.name === 'TimeoutError' ? 'timed out after 20 s' : error.cause?.code || error.cause?.message || error.message;
    return failure('error', String(reason).slice(0, 160));
  }
}

async function readPage(url, finalUrl, { bytes, contentType }, { now, pdfText, migrate }) {
  const type = contentType.split(';')[0].trim().toLowerCase();
  const page = { status: 'ok', contentType: type };
  if (finalUrl !== url) page.finalUrl = finalUrl;
  const isPdf = type.includes('pdf') || bytes.subarray(0, 5).toString('latin1') === '%PDF-';
  if (isPdf || (type && !/text|html|xml|json/.test(type))) {
    page.byteHash = sha(bytes);
    const text = isPdf ? await pdfText(bytes) : null;
    if (text === null) {
      page.mode = 'bytes';
      page.lines = [];
    } else {
      page.lines = cleanLines(text.replace(/\f/g, '\n'), now());
      if (page.lines.join(' ').length < THIN_CHARS) return failure('thin', 'PDF has under 200 characters of text');
    }
  } else {
    const html = decodeBody(bytes, contentType);
    const timestamp = now();
    page.lines = /text\/plain/.test(type) ? cleanLines(html, timestamp) : extractLines(html, timestamp, page);
    // Old hashes cannot recover term/value associations or discarded labels.
    // Replay the former renderer on the SAME response once. Only an exact
    // match under the old comparison permits a silent upgrade.
    if (migrate && page.headings) {
      const old = { legacy: true };
      old.lines = extractLines(html, timestamp, old);
      old.facts = extractFacts(old.lines);
      page.previousFormat = summarise(old);
    }
    const text = page.lines.join(' ');
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
    // A block page is short AND carries a known marker. A long page that mentions captcha is a real page.
    if (text.length < 1500 && CHALLENGE.test(`${title} ${text}`)) return failure('blocked', 'bot check or JavaScript page');
    if (text.length < THIN_CHARS) {
      return CHALLENGE.test(html) ? failure('blocked', 'bot check or JavaScript page') : failure('thin', `only ${text.length} characters of text`);
    }
  }
  page.facts = extractFacts(page.lines);
  return page;
}

/* ---------- Comparing ---------- */

function subtract(a, b) {
  const left = new Map();
  for (const item of b) left.set(item, (left.get(item) || 0) + 1);
  return a.filter(item => {
    if (!left.get(item)) return true;
    left.set(item, left.get(item) - 1);
    return false;
  });
}

/** The stored form of a fetched page: hashes and facts, never text. */
function summarise(page) {
  const out = { contentType: page.contentType };
  if (page.finalUrl) out.finalUrl = page.finalUrl;
  if (page.mode) out.mode = page.mode;
  if (page.byteHash) out.byteHash = page.byteHash;
  out.textHash = sha(page.lines.join('\n'));
  out.lines = page.lines.map(lineHash);
  if (page.headings && !page.legacy) out.format = 2;
  out.headings = page.headings || {}; // line index -> level; no heading text stored
  out.facts = page.facts;
  return out;
}

// Prefix each line with its heading path, then compare as a multiset.
function sectionLines({ lines, headings }) {
  const path = [];
  return lines.map((hash, i) => {
    const level = headings[i];
    if (level) {
      path.length = level - 1;
      path.push(hash);
    }
    return `${path.join('/')}:${hash}`;
  });
}

/** null when the page matches the accepted baseline. */
function compare(entry, latest) {
  const none = { factsGone: [], factsNew: [], linesAdded: [], linesRemoved: [] };
  // Without text on either side only the bytes can be compared.
  if (entry.mode === 'bytes' || latest.mode === 'bytes') return entry.byteHash === latest.byteHash ? null : none;
  // Legacy snapshots have sorted hashes and no heading information. Compare
  // plain hashes once; only a match or explicit acceptance upgrades the entry.
  const before = entry.headings ? sectionLines(entry) : entry.lines;
  const after = entry.headings ? sectionLines(latest) : latest.lines;
  const plain = key => key.slice(key.lastIndexOf(':') + 1);
  const diff = {
    factsGone: entry.facts.filter(f => !latest.facts.includes(f)),
    factsNew: latest.facts.filter(f => !entry.facts.includes(f)),
    linesAdded: subtract(after, before).map(plain),
    linesRemoved: subtract(before, after).map(plain),
  };
  return Object.values(diff).some(list => list.length) ? diff : null;
}

/* ---------- Storage ---------- */

const ENTRY_ORDER = ['status', 'reason', 'firstSeen', 'checked', 'contentType', 'finalUrl', 'ids', 'mode', 'byteHash', 'textHash', 'format', 'lines', 'headings', 'facts', 'pending', 'change'];
const ordered = entry => Object.fromEntries(ENTRY_ORDER.filter(k => entry[k] !== undefined).map(k => [k, entry[k]]));

function writeAtomic(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, content);
  fs.renameSync(temp, file);
}

function createStore(rootDir, dryRun) {
  const dir = path.join(rootDir, 'research/page-watch');
  const baselineFile = path.join(dir, 'baseline.json');
  const textFile = (url, latest) => path.join(dir, 'text', `${sha(url).slice(0, 20)}${latest ? '.new' : ''}.txt`);
  const memory = new Map();
  const store = {
    load() {
      if (!fs.existsSync(baselineFile)) return {};
      // A damaged baseline must stop the run: overwriting it would forget every open change.
      const data = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
      if (!data || typeof data.urls !== 'object') throw new Error('baseline.json is not in the expected shape');
      return data.urls;
    },
    readText(url, latest) {
      const file = textFile(url, latest);
      if (memory.has(file)) return memory.get(file);
      return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : null;
    },
    writeText(url, lines, latest) {
      memory.set(textFile(url, latest), lines);
      if (!dryRun) writeAtomic(textFile(url, latest), lines.join('\n'));
    },
    removeText(url, latest) {
      memory.set(textFile(url, latest), null);
      if (!dryRun) fs.rmSync(textFile(url, latest), { force: true });
    },
    save(urls, report) {
      if (dryRun) return;
      const sorted = Object.fromEntries(Object.keys(urls).sort().map(url => [url, ordered(urls[url])]));
      writeAtomic(baselineFile, `${JSON.stringify({ version: 1, urls: sorted }, null, 1)}\n`);
      writeAtomic(path.join(dir, 'REPORT.md'), report);
    },
  };
  return store;
}

/* ---------- Report ---------- */

const safeLine = line => (line.length > 200 ? `${line.slice(0, 197)}...` : line).replace(/`/g, "'").replace(/[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi, '[email]');
const rankOf = change => (change.factsGone.length || change.factsNew.length ? 0 : change.keyword ? 1 : 2);

function rankChanges(urls) {
  return Object.keys(urls).filter(url => urls[url].change).sort((a, b) =>
    rankOf(urls[a].change) - rankOf(urls[b].change) || (urls[b].ids?.length || 0) - (urls[a].ids?.length || 0) || a.localeCompare(b));
}

function textFor(store, url, latest, hashes) {
  const lines = store.readText(url, latest);
  if (!lines) return null;
  const left = [...hashes];
  return lines.filter(line => { const i = left.indexOf(lineHash(line)); if (i < 0) return false; left.splice(i, 1); return true; });
}

function buildReport({ urls, uses, verified, store, today }) {
  const changed = rankChanges(urls);
  const out = ['# Official page watch', '', `Generated: ${today}`, '',
    'Same means the page has not changed since its first check. It does not mean our record is right.', '', `## Changed (${changed.length})`, ''];
  if (!changed.length) out.push('None', '');
  for (const url of changed) {
    const entry = urls[url], change = entry.change;
    const use = uses.get(url);
    const who = entry.ids?.length
      ? entry.ids.map(id => `${id} (verified ${verified[id] || 'unknown'})`).join(', ')
      : [...(use?.labels || [])].join('; ') || 'unknown';
    out.push(`### ${url}`, '', `- Used by: ${who}`, `- First seen changed: ${change.seen}`);
    if (change.factsGone.length) out.push(`- Facts gone: ${change.factsGone.join(' · ')}`);
    if (change.factsNew.length) out.push(`- Facts new: ${change.factsNew.join(' · ')}`);
    if (change.latest.mode === 'bytes' || entry.mode === 'bytes') out.push('- The file bytes changed. No text to compare (pdftotext missing or not a PDF).');
    const removedHashes = new Set(change.linesRemoved);
    if (change.linesAdded.some(hash => removedHashes.has(hash))) out.push('- Some text now appears under a different heading.');
    const added = textFor(store, url, true, change.linesAdded);
    if (added?.length) out.push(...added.slice(0, 8).map(line => `- New: \`${safeLine(line)}\``));
    if (change.linesAdded.length > (added ? Math.min(added.length, 8) : 0)) out.push(`- New lines not shown: ${change.linesAdded.length - (added ? Math.min(added.length, 8) : 0)}`);
    const removed = textFor(store, url, false, change.linesRemoved);
    if (removed?.length) out.push(...removed.slice(0, 8).map(line => `- Removed: \`${safeLine(line)}\``));
    if (change.linesRemoved.length > (removed ? Math.min(removed.length, 8) : 0)) out.push(`- Removed lines not shown: ${change.linesRemoved.length - (removed ? Math.min(removed.length, 8) : 0)}`);
    out.push('');
  }
  for (const [status, title] of [['blocked', 'Blocked'], ['thin', 'Thin'], ['error', 'Errors']]) {
    const list = Object.keys(urls).filter(url => urls[url].status === status).sort();
    out.push(`## ${title} (${list.length})`, '',
      ...(list.length ? list.map(url => `- ${url} (${urls[url].reason})${urls[url].ids?.length ? ` — ${urls[url].ids.join(', ')}` : ''}`) : ['None']), '');
  }
  const pending = Object.keys(urls).filter(url => urls[url].pending).sort();
  if (pending.length) out.push('## Pending: two versions seen. Check again next run.', '', ...pending.map(url => `- ${url}`), '');
  const bytesOnly = Object.keys(urls).filter(url => urls[url].mode === 'bytes').sort();
  if (bytesOnly.length) out.push('## Compared by bytes only', '', ...bytesOnly.map(url => `- ${url}`), '');
  return out.join('\n');
}

/* ---------- Run ---------- */

class UsageError extends Error {}

function parseArgs(args) {
  const options = { only: null, accept: null, dryRun: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--dry-run' && !options.dryRun) options.dryRun = true;
    else if ((arg === '--only' || arg === '--accept') && !options[arg.slice(2)]) {
      const value = args[++i];
      const list = value?.split(',').map(s => s.trim());
      if (!list || value.startsWith('--') || list.some(s => !s)) throw new UsageError(`Missing value for ${arg}`);
      options[arg.slice(2)] = list;
    } else throw new UsageError(`Unknown or repeated option: ${arg}`);
  }
  if (options.only && options.accept) throw new UsageError('--only and --accept cannot be used together');
  return options;
}

/** Keys of `urls` matched by a URL, a benefit id, or (for --only) a host. */
function select(tokens, urls, idsOf, allowHost) {
  const chosen = new Set();
  for (const token of tokens) {
    const matches = [...urls].filter(url => {
      if (idsOf(url).includes(token)) return true;
      if (!allowHost) return url === stripFragment(token);
      const host = new URL(url).hostname;
      return host === token || host === `www.${token}`;
    });
    if (!matches.length) throw new UsageError(`Nothing matches: ${token}`);
    matches.forEach(url => chosen.add(url));
  }
  return [...chosen];
}

function accept(urls, store, tokens) {
  const chosen = select(tokens, Object.keys(urls), url => urls[url].ids || [], false);
  const accepted = [];
  for (const url of chosen.sort()) {
    const entry = urls[url];
    if (!entry.change) continue;
    const { latest } = entry.change;
    for (const key of ['contentType', 'finalUrl', 'mode', 'byteHash', 'textHash', 'format', 'lines', 'headings', 'facts']) {
      if (latest[key] === undefined) delete entry[key]; else entry[key] = latest[key];
    }
    delete entry.change;
    const text = store.readText(url, true);
    if (text && sha(text.join('\n')) === latest.textHash) store.writeText(url, text, false);
    else store.removeText(url, false);
    store.removeText(url, true);
    accepted.push(url);
  }
  return accepted;
}

// Hold the lock from before load through the report write, including --accept.
function lockStore(rootDir) {
  const file = path.join(rootDir, 'research/page-watch/watch.lock');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const claim = () => fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
  try {
    claim();
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const busy = new Error(`Page watch is locked. Retry when it finishes. If no check is running, remove ${file}.`);
    const pid = Number(fs.readFileSync(file, 'utf8'));
    if (!Number.isSafeInteger(pid) || pid <= 0) throw busy;
    let dead = false;
    try { process.kill(pid, 0); }
    catch (e) { dead = e.code === 'ESRCH'; }
    if (!dead) throw busy;
    // Only one contender may clear a dead process's lock. Recheck the owner
    // under this guard in case another run has already replaced it.
    const guard = `${file}.recover`;
    try { fs.mkdirSync(guard); }
    catch { throw new Error(`Lock recovery in progress. Retry later. If abandoned, remove ${guard}.`); }
    try {
      if (Number(fs.readFileSync(file, 'utf8')) !== pid) throw busy;
      fs.unlinkSync(file);
      claim();
    } finally { fs.rmdirSync(guard); }
  }
  return () => fs.unlinkSync(file);
}

async function watch(options = {}) {
  if (options.dryRun) return runWatch(options);
  const unlock = lockStore(options.rootDir || ROOT);
  try { return await runWatch(options); }
  finally { unlock(); }
}

async function runWatch({ rootDir = ROOT, only = null, accept: toAccept = null, dryRun = false,
  fetch = globalThis.fetch, now = Date.now, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
  pdfText = pdfToText, collected = null } = {}) {
  const started = now();
  const today = new Date(started).toISOString().slice(0, 10);
  const { urls: uses, verified } = collected || collectUrls({ rootDir });
  const store = createStore(rootDir, dryRun);
  const urls = store.load();
  const idsOf = url => unique([...(uses.get(url)?.ids || [])]);
  const report = () => buildReport({ urls, uses, verified, store, today });

  if (toAccept) {
    const accepted = accept(urls, store, toAccept);
    store.save(urls, report());
    return { accepted };
  }

  const wanted = only ? select(only, [...uses.keys()], idsOf, true) : [...uses.keys()];
  // URLs the site no longer uses leave the baseline.
  for (const url of Object.keys(urls)) {
    if (uses.has(url)) continue;
    delete urls[url];
    store.removeText(url, false);
    store.removeText(url, true);
  }

  const throttle = createThrottle({ now, sleep });
  const get = url => fetchPage(url, { fetch, throttle, now, pdfText,
    migrate: urls[url]?.textHash && !urls[url].format && !urls[url].mode });
  const compareAccepted = (entry, page) => {
    if (page.previousFormat && !compare(entry, page.previousFormat)) return null;
    return compare(entry, summarise(page));
  };
  // One queue per host, biggest first, up to ten hosts at a time.
  const eachByHost = async (list, task) => {
    const groups = new Map();
    for (const url of list) {
      const host = new URL(url).hostname;
      if (!groups.has(host)) groups.set(host, []);
      groups.get(host).push(url);
    }
    const queue = [...groups.values()].sort((a, b) => b.length - a.length);
    await Promise.all(Array.from({ length: Math.min(PARALLEL_HOSTS, queue.length) }, async () => {
      for (let group = queue.shift(); group; group = queue.shift()) for (const url of group) await task(url);
    }));
  };

  const pages = new Map();
  await eachByHost(wanted, async url => pages.set(url, await get(url)));

  // Confirm changes and apparent reversions. A disputed pair never becomes
  // an ignore list, and never overwrites a change awaiting review.
  const candidates = wanted.filter(url => {
    const entry = urls[url], page = pages.get(url);
    if (!entry?.textHash || page.status !== 'ok') return false;
    return entry.pending || entry.change || compareAccepted(entry, page);
  });
  await eachByHost(candidates, async url => {
    const first = pages.get(url), second = await get(url);
    if (second.status !== 'ok') {
      pages.set(url, second);
      return;
    }
    const pending = compare(summarise(first), summarise(second));
    if (pending) urls[url].pending = pending;
    else delete urls[url].pending;
  });

  const counts = { checked: wanted.length, same: 0, changed: 0, pending: 0, new: 0, thin: 0, blocked: 0, errors: 0, seconds: 0 };
  for (const url of wanted) {
    const page = pages.get(url);
    const entry = urls[url] || (urls[url] = {});
    entry.status = page.status;
    entry.checked = today;
    const ids = idsOf(url);
    if (ids.length) entry.ids = ids; else delete entry.ids;
    if (page.status !== 'ok') {
      // Only the status is recorded. The baseline and any open change stay as they are.
      entry.reason = page.reason;
      counts[page.status === 'error' ? 'errors' : page.status]++;
      if (entry.change) counts.changed++;
      continue;
    }
    delete entry.reason;
    if (entry.pending) {
      counts.pending++;
      if (entry.change) counts.changed++;
      continue;
    }
    const latest = summarise(page);
    if (!entry.textHash) {
      Object.assign(entry, latest, { firstSeen: today });
      store.writeText(url, page.lines, false);
      counts.new++;
      continue;
    }
    const diff = compareAccepted(entry, page);
    if (!diff) {
      if ((!entry.headings || page.previousFormat) && !entry.mode && !latest.mode) {
        Object.assign(entry, latest);
        store.writeText(url, page.lines, false);
      }
      delete entry.change;
      store.removeText(url, true);
      // Keep a local copy of the accepted text so removed lines can be shown later.
      if (!store.readText(url, false) && latest.textHash === entry.textHash) store.writeText(url, page.lines, false);
      counts.same++;
      continue;
    }
    store.writeText(url, page.lines, true);
    const texts = [...(textFor(store, url, true, diff.linesAdded) || []), ...(textFor(store, url, false, diff.linesRemoved) || [])];
    entry.change = { seen: entry.change?.seen || today, keyword: texts.some(line => KEYWORDS.test(line)), ...diff, latest };
    counts.changed++;
  }
  counts.seconds = Math.round((now() - started) / 1000);
  store.save(urls, report());
  return { counts, urls, report: report() };
}

async function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    const result = await watch(options);
    if (result.accepted) {
      console.log(result.accepted.length ? `Accepted:\n${result.accepted.join('\n')}` : 'No open change to accept.');
    } else {
      console.log(Object.entries(result.counts).map(([key, value]) => `${key}: ${value}`).join('\n'));
    }
    if (options.dryRun) console.log('Dry run: nothing was written.');
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(`Usage error: ${error.message}\n${USAGE}`);
      process.exitCode = 2;
    } else {
      console.error(`Page watch failed: ${error.stack || error.message}`);
      process.exitCode = 1;
    }
  }
}

module.exports = { watch, collectUrls, extractLines, extractFacts, cleanLines, parseArgs, UsageError };
if (require.main === module) main();
