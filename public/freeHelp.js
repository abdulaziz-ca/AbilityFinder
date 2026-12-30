/* "Help with this": who can help with one program, and how to reach them.
   Shared by the app, the static guides (scripts/gen-guide-pages.js) and tests.
   The helpers themselves live in HELP_ORGS (data.js). PROGRAM_HELP is data, not
   live word matching: it was generated from the `programs` and `topics` fields of
   research/2026-12-free-help/helpers.json and alberta-clinics.json. A helper is in
   an `appeals` list only when its page names that appeal, or (helps.issues) names
   the program, in which case the row says "Ask if they can help with an appeal". */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderFreeHelp = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const AB_APPEALS = ["eclc", "student-legal-assistance-calgary", "lethbridge-legal-guidance", "central-alberta-community-legal-clinic"];
  const NATIONAL_FORMS = ["disability-alliance-canada", "barrier-free-benefits"];
  const PROGRAM_HELP = {
    aish: { forms: ["vad"], appeals: AB_APPEALS },
    adap: { forms: ["vad"], appeals: AB_APPEALS, appealsNote: "adap" },
    "ab-income-support": { appeals: ["eclc", "student-legal-assistance-calgary", "lethbridge-legal-guidance"] },
    dtc: {
      forms: ["vad", "dabc-access-dtc", "pe-resourceabilities", ...NATIONAL_FORMS, "rdsp-helpline", "vlrc-gain"],
      appeals: ["dabc-access-dtc", ...NATIONAL_FORMS, "vlrc-gain"],
    },
    "cdb-adult": { forms: ["vad", ...NATIONAL_FORMS, "vlrc-gain"], appeals: ["barrier-free-benefits", "vlrc-gain"] },
    rdsp: { forms: ["dabc-access-dtc", "pe-resourceabilities", "rdsp-helpline", "barrier-free-benefits"] },
    "cpp-disability": {
      forms: ["vad", "dabc-advocacy-access", "dcac", "ns-dals", "pe-resourceabilities", "disability-alliance-canada"],
      appeals: ["eclc", "central-alberta-community-legal-clinic", "lethbridge-legal-guidance", "dabc-advocacy-access", "dcac", "legal-aid-manitoba-mb", "unb-legal-clinic", "ns-legal-aid", "ns-dals", "ns-sci", "pe-resourceabilities", "disability-alliance-canada"],
    },
    "bc-pwd-designation": { forms: ["dabc-advocacy-access"], appeals: ["dabc-advocacy-access"] },
    "bc-disability-assistance-pwd": { forms: ["dabc-advocacy-access"], appeals: ["dabc-advocacy-access"] },
    "bc-ppmb": { formsGap: "ppmb", appealsGap: "ppmb" },
    odsp: { formsGap: "odsp", appeals: ["legal-aid-ontario-clinics-on"] },
    "on-ontario-works": { appeals: ["legal-aid-ontario-clinics-on"] },
    "sk-said": { formsGap: "said", appeals: ["inclusion-saskatchewan", "classic-saskatoon-sk"], appealsNote: "said" },
    "sk-income-support": { appeals: ["inclusion-saskatchewan", "classic-saskatoon-sk"] },
    "mb-eia": { formsGap: "eia", appeals: ["legal-aid-manitoba-mb"] },
    "nb-social-assistance": { appealsGap: "nbSocial" },
    "nb-disability-support-program": { forms: ["nb-inclusion"], appealsGap: "nbDsp" },
    "nl-income-support": { appealsGap: "nlIncome" },
    "ns-income-assistance": { forms: ["ns-dals"], appeals: ["ns-legal-aid", "ns-dals", "ns-sci"] },
    "ns-disability-support-program": { forms: ["ns-dals"], appeals: ["ns-dals"] },
    "pe-social-assistance": { forms: ["pe-resourceabilities"], appealsGap: "pe" },
    "pe-accessability-supports": { forms: ["pe-resourceabilities"], appealsGap: "pe" },
    "qc-aide-sociale": { appeals: ["qc-aide-juridique"] },
    "qc-solidarite-sociale": { appeals: ["qc-aide-juridique"] },
  };

  const PROVINCES = { Alberta: "AB", "British Columbia": "BC", "Metro Vancouver": "BC", Ontario: "ON", Saskatchewan: "SK", Manitoba: "MB", "New Brunswick": "NB", "Nova Scotia": "NS", "Prince Edward Island": "PE", "Newfoundland and Labrador": "NL", Quebec: "QC" };
  const TWO_ELEVEN_IDS = { AB: "ab-211", BC: "bc-211", ON: "211-ontario", SK: "211-saskatchewan", MB: "211-manitoba", NB: "nb-211", NS: "ns-211", PE: "pe-211", NL: "nl-211", QC: "qc-211" };
  // The name each program goes by on a clinic's page, for the "Ask about an appeal" line.
  const ISSUE_LABELS = { aish: ["AISH"], adap: ["AISH"], "ab-income-support": ["Income Support"], "cpp-disability": ["CPP disability", "Canada Pension Plan"], "sk-said": ["social assistance"], "sk-income-support": ["social assistance"] };

  const escHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const digits = (v) => String(v).replace(/[^0-9+]/g, "");
  const covers = (org, province) => org.coverage.includes("CA") || (!!province && org.coverage.includes(province));
  const local = (org, province) => !!province && org.coverage.includes(province);
  const activeNotice = (org, today) => (org.notice && (!org.notice.until || today <= org.notice.until) ? org.notice.text : "");

  /* A guide that already names a helper does not get it again. */
  function alreadyNamed(b, org) {
    const text = JSON.stringify([b.summary, b.note, b.detail]) || "";
    const bare = text.replace(/[^0-9a-zA-Z]/g, "");
    const numbers = [org.channels?.phone, org.channels?.tollFree].flatMap(list)
      .map((n) => digits(Array.isArray(n) ? n[0] : n)).filter((n) => n.length >= 10);
    return text.includes(org.name.replace(/\s*\(.*\)$/, "")) || numbers.some((n) => bare.includes(n.replace(/^1(?=\d{10}$)/, "")));
  }

  /* province: the program's own, else the person's, else null (national helpers only). */
  function forGuide(b, province, orgs) {
    const municipal = b.level !== "Federal" && !PROVINCES[b.level];
    const entry = (!municipal && PROGRAM_HELP[b.id]) || {};
    const byId = new Map(orgs.map((o) => [o.id, o]));
    const max = province === "AB" ? 4 : 3;
    const pick = (ids) => (ids || []).map((id) => byId.get(id))
      .filter((o) => o && covers(o, province) && !alreadyNamed(b, o))
      .sort((a, z) => Number(local(z, province)) - Number(local(a, province)))
      .slice(0, max);
    const groups = ["forms", "appeals"].map((key) => ({
      key, orgs: pick(entry[key]), gap: entry[`${key}Gap`] || "", note: entry[`${key}Note`] || "",
    })).map((g) => (g.orgs.length ? g : { ...g, note: "" }));
    return {
      municipal, province,
      groups: groups.filter((g) => g.orgs.length || g.gap),
      two11: byId.get(TWO_ELEVEN_IDS[province]) || null,
    };
  }

  function contactLinks(org, t, lang, linkClass = "") {
    const c = org.channels || {};
    const name = org.name;
    // A phone number never breaks across lines; the words around it may.
    const words = (label) => escHtml(label).replace(/\+?\d[\d ()-]{5,}\d/g, '<span class="fh-n">$&</span>');
    // The first way to reach them is the main button.
    let first = true;
    const link = (href, label, extra = "") => {
      const main = first ? " main" : "";
      first = false;
      return `<a class="fh-link k-btn${main}${linkClass ? ` ${linkClass}` : ""}" href="${escHtml(href)}"${extra} aria-label="${escHtml(`${label}: ${name}`)}">${words(label)}</a>`;
    };
    const plain = (label) => `<span class="fh-fact">${escHtml(label)}</span>`;
    const label = (key, value) => t(`fh.way.${key}`, lang).replace("{n}", value);
    const numbers = (key, value, scheme) => list(value).map((n) => {
      const [number, tag] = Array.isArray(n) ? n : [n, ""];
      return link(`${scheme}:${digits(number)}`, label(key, number) + (tag ? ` (${tag})` : ""));
    });
    const ext = ' target="_blank" rel="noopener noreferrer"';
    const out = [
      ...numbers("phone", c.phone, "tel"),
      ...numbers("tollFree", c.tollFree, "tel"),
      ...(c.text ? [link(`sms:${digits(c.text)}`, c.textNote || label("text", c.text))] : []),
      ...numbers("tty", c.tty, "tel"),
      // A relay value with no number is a statement, not something to dial.
      ...(c.relay ? [/^[\d\s().+-]+$/.test(c.relay) ? link(`tel:${digits(c.relay)}`, label("relay", c.relay)) : plain(c.relay)] : []),
      ...(c.sign ? [plain(label("sign", c.sign))] : []),
      ...(c.chat ? [link(c.chat, t("fh.way.chat", lang), ext)] : []),
      ...(c.email ? [link(`mailto:${c.email}`, label("email", c.email))] : []),
      ...(c.form ? [link(c.form, t("fh.way.form", lang), ext)] : []),
      ...(c.inPerson ? [plain(label("inPerson", c.inPerson))] : []),
    ];
    if (org.url && org.url !== c.form && org.url !== c.chat) out.push(link(org.url, label("web", org.urlText), ext));
    return out.join("");
  }

  const costLine = (org, t, lang) => org.costText || t(org.cost === "free" ? "fh.cost.free" : org.cost === "income" ? "fh.cost.income" : "fh.cost.ask", lang);
  const langAttr = (org, lang) => ((org.lang || "en") === lang ? "" : ` lang="${org.lang || "en"}"`);
  const issueLine = (org, t, lang, labels) => {
    const named = (org.helps?.issues || []).filter((x) => !labels || labels.includes(x));
    return named.length ? `<p class="fh-issue"${langAttr(org, lang)}>${escHtml(t("fh.issue", org.lang || "en").replace("{p}", named.join(", ")))}</p>` : "";
  };

  function rowHtml(org, { t, lang, today, programId, linkClass }) {
    const notice = activeNotice(org, today);
    const labels = ISSUE_LABELS[programId] || [];
    const named = (org.helps?.appeals || []).length && !(org.helps?.issues || []).length;
    const A = langAttr(org, lang);
    return `<li class="fh-row" data-helper="${escHtml(org.id)}"><p class="fh-name"${A}>${escHtml(org.name)}</p>
<p class="fh-serves"${A}>${escHtml(org.serves || "")}</p><p class="fh-cost k-tag"${org.costText ? A : ""}>${escHtml(costLine(org, t, lang))}</p>${named ? "" : issueLine(org, t, lang, labels)}${notice ? `<p class="fh-notice"${A}>${escHtml(notice)}</p>` : ""}
<p class="fh-links">${contactLinks(org, t, lang, linkClass)}</p></li>`;
  }

  /* The inside of a guide's "Free help near you" row: groups by need, first three open. */
  function guideBody(b, { province, orgs, t, lang = "en", today, linkClass = "", app = false }) {
    const found = forGuide(b, province, orgs);
    const ctx = { t, lang, today, programId: b.id, linkClass };
    const two11 = () => (found.two11
      ? `<ul class="fh-list">${rowHtml(found.two11, ctx)}</ul>`
      : `<p class="fh-links"><a class="fh-link k-btn main${linkClass ? ` ${linkClass}` : ""}" href="https://211.ca/" target="_blank" rel="noopener noreferrer">${escHtml(t("fh.211", lang))}</a></p>`);
    const rows = (orgsShown) => `<ul class="fh-list">${orgsShown.map((o) => rowHtml(o, ctx)).join("")}</ul>`;
    const list = (all) => (all.length > 3
      ? `${rows(all.slice(0, 3))}<details class="fh-rest"><summary>${escHtml(t("h2.more", lang).replace("{n}", all.length - 3))}</summary>${rows(all.slice(3))}</details>`
      : rows(all));
    const groups = found.groups.map((g) => `<div class="fh-group" data-fh="${g.key}"><h3 tabindex="-1">${escHtml(t(`fh.group.${g.key}`, lang))}</h3>${g.gap ? `<p class="fh-gap">${escHtml(t(`fh.gap.${g.gap}`, lang))}</p>` : ""}${g.note ? `<p class="fh-gap">${escHtml(t(`fh.note.${g.note}`, lang))}</p>` : ""}${g.orgs.length ? list(g.orgs) : ""}</div>`).join("");
    // One 211 block for the whole section: after a gap, or when nothing matched.
    const fallback = !found.groups.length || found.groups.some((g) => !g.orgs.length) ? two11() : "";
    const moreUrl = `/?view=help${province ? `&in=${province}` : ""}`;
    const more = `<p class="fh-more"><a class="fh-link k-btn${linkClass ? ` ${linkClass}` : ""}" href="${moreUrl}"${app ? ` data-more-help="${province || ""}"` : ""}>${escHtml(t("fh.more", lang))}</a></p>`;
    return `<div class="free-help-body">${groups}${fallback}${more}</div>`;
  }

  /* The same thing as its own expander, "Help with this". */
  function sectionHtml(b, opts) {
    const { open = false, t, lang = "en" } = opts;
    const found = forGuide(b, opts.province, opts.orgs);
    return `<details class="free-help"${open && !found.municipal ? " open" : ""}><summary>${escHtml(t("fh.title", lang))}</summary>${guideBody(b, opts)}</details>`;
  }

  const KINDS = ["forms", "appeals", "local"];
  const WAYS = ["phone", "textchat", "tty", "sign", "inPerson"];
  const kindsOf = (org) => KINDS.filter((k) => (k === "forms" ? org.helps?.forms?.length : k === "appeals" ? org.helps?.appeals?.length || org.helps?.issues?.length : org.helps?.navigation));
  const waysOf = (org) => {
    const c = org.channels || {};
    return WAYS.filter((w) => (w === "phone" ? c.phone || c.tollFree : w === "textchat" ? c.text || c.chat : w === "tty" ? c.tty || c.relay : c[w]));
  };

  /* One card on the full help list. */
  function cardHtml(org, { t, lang, today }) {
    const notice = activeNotice(org, today);
    const A = langAttr(org, lang);
    const fact = (key, value) => (value ? `<p class="fh-fact-line">${escHtml(t(`fh.${key}`, lang))} <span${A}>${escHtml(value)}</span></p>` : "");
    return `<div class="help-card" data-helper="${escHtml(org.id)}" data-kinds="${kindsOf(org).join(" ")}" data-ways="${waysOf(org).join(" ")}">
<h3${A}>${escHtml(org.name)}</h3><p class="summary"${A}>${escHtml(org.summary)}</p>${issueLine(org, t, lang)}${fact("serves", org.serves)}<p class="fh-cost k-tag"${org.costText ? A : ""}>${escHtml(costLine(org, t, lang))}</p>${notice ? `<p class="fh-notice"${A}>${escHtml(notice)}</p>` : ""}${fact("languages", org.languages)}${fact("hours", org.hours)}
<div class="help-actions">${contactLinks(org, t, lang)}</div></div>`;
  }

  return { PROGRAM_HELP, TWO_ELEVEN_IDS, PROVINCES, KINDS, WAYS, forGuide, guideBody, sectionHtml, cardHtml, rowHtml, contactLinks, kindsOf, waysOf, activeNotice, alreadyNamed };
});
