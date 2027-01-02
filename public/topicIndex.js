/* What the app needs at boot about the topic pages, so that topics.js (the page
   text) is only downloaded when a topic is opened. topics.js merges META back
   into TOPICS, and test/documents.test.js guards the two against drifting.

   DOC_IDS is data, not live word matching: it was generated from section (b) of
   research/2026-12-documents/DOCUMENTS.md (record ids whose documents list
   names that kind of paper). The "consent to check income" group is left out:
   the documents page has no section that answers it. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderTopicIndex = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const META = {
    "aish-or-adap": {"guideLinks":["aish","adap"],"linkText":{"en":"AISH or ADAP? See the differences","fr":"AISH ou ADAP? Voir les différences"}},
    "tax-time": {"guideLinks":["dtc","medical-expense-tax-credit","canada-caregiver-credit","cdb-adult"],"linkText":{"en":"Filing your taxes? Open the tax-time checklist","fr":"Impôts : voir la liste à cocher (en anglais)"},"season":{"from":"2027-01-01","to":"2027-04-30"}},
    "dtc-changes": {"guideLinks":["dtc","cdb-adult","rdsp","child-disability-benefit"],"linkText":{"en":"The tax credit may change: see what is proposed","fr":"Le crédit d’impôt pourrait changer : voir la proposition (en anglais)"}},
    "working-on-assistance": {"guideLinks":["aish","adap","bc-disability-assistance-pwd","sk-said","mb-supports-persons-disabilities","mb-eia","odsp","on-odsp-employment-supports","qc-solidarite-sociale","qc-revenu-base","nb-social-assistance","ns-income-assistance","pe-accessability-supports","pe-social-assistance","nl-income-support","cpp-disability","cdb-adult"],"anchors":{"aish":"ab","adap":"ab","bc-disability-assistance-pwd":"bc","sk-said":"sk","mb-supports-persons-disabilities":"mb","mb-eia":"mb","odsp":"on","on-odsp-employment-supports":"on","qc-solidarite-sociale":"qc","qc-revenu-base":"qc","nb-social-assistance":"nb","ns-income-assistance":"ns","pe-accessability-supports":"pe","pe-social-assistance":"pe","nl-income-support":"nl","cpp-disability":"federal","cdb-adult":"federal"},"linkText":{"en":"Working while on assistance? See the rules","fr":"Travailler en recevant une aide : voir les règles"}},
    documents: { guideLinks: [] },
    appeals: { guideLinks: [] },
    payments: { guideLinks: [] },
    moving: { guideLinks: [] },
    helping: { guideLinks: [] },
    "find-practitioner": {
      guideLinks: ["dtc", "cpp-disability", "aish", "adap", "parking-placard", "odsp", "on-parking-permit", "bc-pwd-designation", "bc-disability-assistance-pwd", "sk-said", "mb-eia", "mb-supports-persons-disabilities", "nb-social-assistance", "ns-income-assistance", "qc-solidarite-sociale"],
      anchors: { dtc: "who", "cpp-disability": "who", aish: "ab", adap: "ab", "parking-placard": "ab", odsp: "on", "on-parking-permit": "on", "bc-pwd-designation": "bc", "bc-disability-assistance-pwd": "bc", "sk-said": "sk", "mb-eia": "mb", "mb-supports-persons-disabilities": "mb", "nb-social-assistance": "nb", "ns-income-assistance": "ns", "qc-solidarite-sociale": "qc" },
      linkText: { en: "Need someone to sign your form?", fr: "Trouver un professionnel pour remplir votre formulaire (en anglais)" },
    },
    "after-dtc": {
      guideLinks: ["dtc", "rdsp", "child-disability-benefit", "cdb-adult"],
      linkText: { en: "Approved for the tax credit? See what to do next", fr: "Crédit d’impôt approuvé? Voir la suite (en anglais)" },
    },
    "turning-65": {
      guideLinks: ["cpp-disability", "cdb-adult", "oas-allowance", "oas-allowance-survivor", "aish", "adap", "bc-disability-assistance-pwd", "sk-said", "mb-supports-persons-disabilities", "odsp", "qc-solidarite-sociale", "qc-revenu-base", "qc-rente-invalidite", "nb-social-assistance", "nb-disability-support-program", "ns-income-assistance", "pe-accessability-supports", "nl-income-support"],
      anchors: { "cpp-disability": "stops", "cdb-adult": "stops", "oas-allowance": "starts", "oas-allowance-survivor": "starts", aish: "ab", adap: "ab", "bc-disability-assistance-pwd": "bc", "sk-said": "sk", "mb-supports-persons-disabilities": "mb", odsp: "on", "qc-solidarite-sociale": "qc", "qc-revenu-base": "qc", "qc-rente-invalidite": "qc", "nb-social-assistance": "nb", "nb-disability-support-program": "nb", "ns-income-assistance": "ns", "pe-accessability-supports": "pe", "nl-income-support": "nl" },
      linkText: { en: "Turning 65? See what changes", fr: "Bientôt 65 ans? Voir ce qui change (en anglais)" },
    },
    "ask-why": { guideLinks: [], linkText: { en: "Ask why a decision was made", fr: "Demander les raisons d’une décision" } },
  };
  // Topic pages kept in their own file, downloaded only when opened: file and global name.
  const MODULES = {
    "find-practitioner": ["practitioners", "AbilityFinderPractitioners"],
    "after-dtc": ["afterDtc", "AbilityFinderAfterDtc"],
    "turning-65": ["turning65", "AbilityFinderTurning65"],
    "ask-why": ["reasons", "AbilityFinderReasons"],
  };
  // The only ids a saved tick may carry.
  const TICK_IDS = ["t4a-p","t4a-oas","t4a","t5007","t4e","medical-receipts","support-receipts","dtc-notice","last-assessment"];

  // Includes programs where we explicitly found no published steps.
  const APPEAL_KEYS = {
    "ei-sickness": "ei-special",
    "ei-caregiving": "ei-special",
    "oas-gis": "oas",
    "oas-allowance": "oas",
    "oas-allowance-survivor": "oas",
    "veterans-disability": "vac-disability",
    "nihb": "nihb",
    "jordans-principle": "jordan",
    "dtc": "dtc",
    "cpp-disability": "cpp",
    "cpp-childrens-benefit": "cpp",
    "cdb-adult": "cdb",
    "aish": "aish-adap",
    "adap": "aish-adap",
    "ab-income-support": "income-support",
    "fscd": "fscd",
    "pdd": "pdd",
    "aadl": "aadl",
    "adult-health-benefit": "health",
    "child-health-benefit": "health",
    "bc-pwd-designation": "assistance",
    "bc-disability-assistance-pwd": "assistance",
    "bc-income-assistance": "assistance",
    "bc-monthly-nutritional-supplement": "assistance",
    "bc-medical-transportation": "assistance",
    "bc-optical-supplement": "assistance",
    "bc-medical-equipment-devices": "assistance",
    "bc-dental-supplement": "assistance",
    "bc-hearing-supplements": "assistance",
    "bc-ppmb": "assistance",
    "bc-bus-pass": "assistance",
    "bc-at-home-medical": "at-home",
    "bc-at-home-saet": "at-home",
    "bc-clbc": "clbc",
    "bc-autism-funding-under-6": "autism",
    "bc-autism-funding-6-18": "autism",
    "bc-cy-disability-benefit": "youth",
    "sk-said": "said",
    "sk-income-support": "sis",
    "sk-sail": "sail",
    "mb-supports-persons-disabilities": "ssab",
    "mb-eia": "ssab",
    "mb-disability-health-supports": "ssab",
    "mb-community-living-disability-services": "ssab",
    "mb-home-care": "mb-home",
    "odsp": "odsp",
    "acsd": "odsp",
    "on-ontario-works": "ow",
    "on-adp": "devices",
    "ssah": "ssah",
    "ontario-autism-program": "autism-review",
    "on-home-community-care": "on-home",
    "qc-aide-sociale": "aide",
    "qc-solidarite-sociale": "aide",
    "qc-revenu-base": "aide",
    "qc-objectif-emploi": "aide",
    "qc-prestations-speciales": "aide",
    "qc-allocation-famille": "enfant",
    "qc-supplement-enfant-handicape": "enfant",
    "qc-sehnse": "enfant",
    "qc-rente-invalidite": "rente",
    "qc-aides-auditives": "ramq",
    "qc-aides-visuelles": "ramq",
    "qc-appareils-deficience-physique": "ramq",
    "qc-protheses-oculaires": "ramq",
    "qc-lunettes-enfants": "ramq",
    "qc-vignette-stationnement": "vignette",
    "nb-social-assistance": "nb-assistance",
    "nb-disability-support-program": "nb-dsp",
    "ns-income-assistance": "ns-review",
    "ns-disability-support-program": "ns-review",
    "pe-social-assistance": "pe-board",
    "pe-accessability-supports": "pe-board",
    "nl-income-support": "nl-income",
    "nl-home-support": "nl-home",
    "nl-disability-benefit": "nl-benefit",
    "yt-social-assistance": "yt-sa",
    "yt-home-repair": "yt-housing",
    "yt-rent-benefit": "yt-housing",
    "yt-social-housing": "yt-housing",
    "nt-income-assistance": "nt-ia",
    "nt-income-assistance-disability": "nt-ia",
    "nt-extended-health-benefits": "nt-ehb",
    "nt-medical-travel": "nt-travel",
    "nt-public-housing": "nt-housing",
    "nt-mobility-modifications": "nt-housing",
    "nt-seniors-home-repair": "nt-housing",
    "nt-seniors-aging-in-place": "nt-housing",
    "nt-student-disability-grants": "nt-sfa",
    "nt-senior-home-heating": "nt-heat",
    "nu-income-assistance": "nu-ia",
  };

  // Programs with payment help (payments.js).
  const PAYMENT_KEYS = {
    "ei-sickness": "ei-sickness",
    "ei-caregiving": "ei-caregiving",
    "oas-gis": "oas",
    "oas-allowance": "oas",
    "oas-allowance-survivor": "oas",
    "cpp-disability": "cpp",
    "cpp-childrens-benefit": "cpp",
    "cdb-adult": "cdb",
    "child-disability-benefit": "ccb",
    "cwb-disability": "cgeb",
    "aish": "aish-adap",
    "adap": "aish-adap",
    "ab-income-support": "ab-is",
    "fscd": "fscd",
    "bc-disability-assistance-pwd": "bc-assistance",
    "bc-income-assistance": "bc-assistance",
    "bc-ppmb": "bc-assistance",
    "sk-said": "sk-said",
    "sk-income-support": "sk-sis",
    "mb-eia": "mb-eia",
    "mb-supports-persons-disabilities": "mb-mspd",
    "odsp": "odsp",
    "on-ontario-works": "ow",
    "ssah": "ssah",
    "qc-aide-sociale": "qc-aide",
    "qc-solidarite-sociale": "qc-aide",
    "qc-revenu-base": "qc-aide",
    "qc-objectif-emploi": "qc-aide",
    "qc-allocation-famille": "qc-famille",
    "qc-supplement-enfant-handicape": "qc-famille",
    "qc-rente-invalidite": "qc-rente",
    "nb-social-assistance": "nb-assistance",
    "ns-income-assistance": "ns-ia",
    "ns-disability-support-program": "ns-dsp",
    "pe-social-assistance": "pe-sa",
    "pe-accessability-supports": "pe-aas",
    "nl-income-support": "nl-is",
    "nl-disability-benefit": "nl-db",
    "yt-social-assistance": "yt-sa",
    "yt-seniors-income-supplement": "yt-ysis",
    "yt-pioneer-utility-grant": "yt-pug",
    "nt-income-assistance": "nt-ia",
    "nt-income-assistance-disability": "nt-ia",
    "nt-senior-supplementary-benefit": "nt-scsb",
    "nt-senior-home-heating": "nt-heat",
    "nt-child-benefit": "nt-child",
    "nt-housing-benefit": "nt-cnhb",
    "nu-income-assistance": "nu-ia",
    "nu-senior-supplementary-benefit": "nu-scsb",
    "nu-child-benefit": "nu-child",
  };

  // Guides that link to the moving page.
  const MOVING_IDS = ["aish", "adap", "ab-income-support", "bc-disability-assistance-pwd", "sk-said", "sk-income-support", "mb-supports-persons-disabilities", "mb-eia", "odsp", "on-ontario-works", "qc-solidarite-sociale", "qc-aide-sociale", "nb-social-assistance", "ns-income-assistance", "pe-social-assistance", "nl-income-support", "yt-social-assistance", "nt-income-assistance", "nt-income-assistance-disability", "nu-income-assistance"];
  // A Quebec guide's link is in French, like the guide.
  function movingLinkHtml(id, uiLang, t) {
    if (!MOVING_IDS.includes(id)) return "";
    const lang = id.startsWith("qc-") || uiLang === "fr" ? "fr" : "en";
    return ui.action({ href: "/guides/moving", title: t("moving.link", lang), icon: "move", attrs: `lang="${lang}" data-open-topic="moving"` }).replace("<li>", '<li class="moving-link">');
  }

  // Guides that link to the page about helping someone apply.
  const HELPING_IDS = [...MOVING_IDS, "cdb-adult", "cpp-disability", "dtc", "rdsp", "cpp-childrens-benefit", "bc-clbc", "qc-rente-invalidite", "passport-program", "pdd", "fscd"];
  function helpingLinkHtml(id, uiLang, t) {
    if (!HELPING_IDS.includes(id)) return "";
    const lang = id.startsWith("qc-") || uiLang === "fr" ? "fr" : "en";
    return ui.action({ href: "/guides/helping", title: t("helping.link", lang), icon: "person", attrs: `lang="${lang}" data-open-topic="helping"` }).replace("<li>", '<li class="helping-link">');
  }

  const DOC_IDS = {
    noa: "beaumont-recreation-inclusion-subsidy grt-affordable-transit ottawa-equipass london-ontario-renovates windsor-affordable-pass windsor-recreation-assistance hamilton-fare-assist ottawa-hand-in-hand trillium-drug-program medical-expense-tax-credit reddeer-fee-assistance lethbridge-fee-assistance medicinehat-fair-entry strathcona-subsidy bc-fair-pharmacare bc-msp-supplementary-benefits vancouver-leisure-access surrey-leisure-access victoria-life saanich-life kamloops-arch halton-split abbotsford-prc-subsidy maple-ridge-access-pass-financial nanaimo-leap banff-access-program blackfalds-recreation-fee-assistance chestermere-community-access-program drayton-valley-recreation-fee-assistance edson-leisure-assist rocky-mountain-house-rfap strathmore-community-access-card belleville-recreation-fee-assistance chatham-kent-affordable-bus-pass cornwall-fair peterborough-recreation-subsidy campbell-river-life colwood-langford-life cranbrook-leisure-access duncan-leisure-access port-moody-leisure-access prince-rupert-recreation-access quesnel-leisure-access squamish-recreation-access brantford-recreation-subsidy high-river-community-access-program langley-leisure-access-grant nelson-rdck-leisure-access port-coquitlam-financial-assistance bc-rental-assistance-program bc-safer ab-blue-cross-non-group sk-employment-incentive sk-family-respite-intellectual-disability saskatoon-leisure-access-program saskatoon-low-income-bus-pass winnipeg-recreation-fee-assistance nb-healthy-smiles-clear-vision ns-harp ns-housing-repair-accessibility bridgewater-pro-kids ns-child-care-subsidy pe-caregiver-benefit pe-renovation-persons-disabilities pe-home-renovation-seniors pe-seniors-safe-at-home pe-out-of-province-travel pe-seniors-hearing-aid pe-seniors-independence-initiative pe-family-housing pe-seniors-housing pe-seniors-property-tax-deferral st-johns-children-recreation-subsidy st-johns-adult-recreation-subsidy quebec-equimobilite halifax-affordable-transit-pass halifax-recreation-access aish adap waterloo-ontario-renovates hvmp kelowna-recreation-assistance mission-play-pass hinton-low-income-recreation-access devon-resident-affordability sydney-cbrm-low-income-tax-exemption kentville-property-tax-exemption truro-low-income-tax-exemption wolfville-low-income-tax-exemption yarmouth-low-income-tax-exemption amherst-low-income-tax-reduction antigonish-low-income-tax-exemption lunenburg-property-tax-relief ajax-recreation-financial-assistance oshawa-recreation-access-assistance pickering-recreation-financial-assistance pickering-snow-clearing-program thunder-bay-tax-water-credit salmon-arm-access-pass paradise-low-income-tax-assistance torbay-property-tax-reductions conception-bay-south-tax-reductions mount-pearl-tax-relief gander-property-tax-reduction clarenville-property-tax-reduction brooks-recreation-fee-assistance peace-river-taxi-pass slave-lake-leap warman-community-culture-arts-fund whitby-access-program thunder-bay-affordable-access delta-leisure-access-program saint-john-pro-kids yt-pioneer-utility-grant yt-dental-program nt-extended-health-benefits nt-housing-benefit nu-senior-fuel-subsidy yt-rent-benefit yt-social-housing chilliwack-leisure-access-pass york-transit-assistance newmarket-care richmond-hill-fee-assistance bridgewater-low-income-tax-exemption halifax-property-tax-exemption-deferral halifax-snow-removal yellowknife-access-for-all yellowknife-disability-tax-relief coaldale-fee-assistance ottawa-tax-deferral vaughan-recassist hvgb-low-income-tax-relief labrador-city-tax-rebate whistler-play-credit shelburne-low-income-tax-exemption",
    income: "brampton-activeassist toronto-fair-pass toronto-welcome-policy odsp cdb-adult canadian-dental-care-plan child-health-benefit calgary-fair-entry edmonton-fare-assistance airdrie-fair-access woodbuffalo-lift sprucegrove-low-income-transit cochrane-connect-card okotoks-fee-assistance canmore-affordable-services lloydminster-recreation-access fortsask-access bc-healthy-kids bc-raha bc-workbc-assistive-technology bc-sales-tax-credit niagara-transit-benefit-pass new-westminster-financial-assistance prince-george-lap morinville-wrap west-vancouver-recreation-financial-assistance on-child-benefit on-gains on-ontario-works on-trillium-benefit bc-family-benefit ab-sharp bc-subsidized-housing sk-income-support sk-seniors-income-plan sk-personal-care-home-benefit sk-low-income-tax-credit mb-rent-assist mb-prenatal-benefit ns-seniors-care-grant ns-seniors-property-tax-rebate ns-rent-supplement pe-home-energy-low-income pe-social-assistance nl-child-benefit nl-child-care-subsidy qc-allocation-famille qc-credit-solidarite qc-prime-travail-adaptee qc-credit-maintien-domicile brooks-recreation-fee-assistance peace-river-taxi-pass slave-lake-leap warman-community-culture-arts-fund dieppe-pro-kids whitby-access-program thunder-bay-affordable-access delta-leisure-access-program north-vancouver-nvrc-financial-assistance montreal-acces-loisirs saguenay-tarification-sociale saguenay-acces-loisirs levis-acces-loisirs sherbrooke-fonds-sport-loisir",
    address: "grt-affordable-transit windsor-affordable-pass windsor-recreation-assistance hamilton-fare-assist brampton-activeassist mississauga-activeassist ottawa-hand-in-hand ssah aish adap pdd fscd dres ramp calgary-fair-entry edmonton-fare-assistance reddeer-fee-assistance lethbridge-fee-assistance medicinehat-fair-entry grandeprairie-aish-pass strathcona-subsidy airdrie-fair-access woodbuffalo-lift sprucegrove-low-income-transit leduc-subsidies cochrane-connect-card okotoks-fee-assistance canmore-affordable-services lloydminster-recreation-access fortsask-access bc-autism-funding-under-6 bc-autism-funding-6-18 vancouver-leisure-access burnaby-fair-play richmond-rec-fee-subsidy victoria-life saanich-life kelowna-recreation-assistance coquitlam-far kamloops-arch halton-split abbotsford-prc-subsidy abbotsford-specialized-access maple-ridge-access-pass-financial maple-ridge-access-pass-disability nanaimo-leap new-westminster-financial-assistance banff-access-program chestermere-community-access-program drayton-valley-recreation-fee-assistance strathmore-community-access-card belleville-recreation-fee-assistance cornwall-fair peterborough-recreation-subsidy campbell-river-life colwood-langford-life courtenay-comox-rap-leap cranbrook-leisure-access pitt-meadows-fee-subsidy port-moody-leisure-access prince-rupert-recreation-access squamish-recreation-access dawson-creek-leisure-access high-river-community-access-program langley-leisure-access-grant morinville-wrap nelson-rdck-leisure-access port-coquitlam-financial-assistance on-healthy-smiles on-ontario-works on-seniors-dental sk-autism-individualized-funding saskatoon-leisure-access-program saskatoon-low-income-bus-pass ns-rent-supplement ns-public-housing ns-child-care-subsidy pe-social-assistance pe-family-housing pe-seniors-housing nl-child-care-subsidy st-johns-children-recreation-subsidy st-johns-adult-recreation-subsidy gatineau-echo mission-play-pass brooks-recreation-fee-assistance slave-lake-leap devon-resident-affordability dieppe-pro-kids ajax-recreation-financial-assistance clarington-fee-assistance oshawa-recreation-access-assistance whitby-access-program thunder-bay-affordable-access delta-leisure-access-program north-vancouver-nvrc-financial-assistance salmon-arm-access-pass montreal-acces-loisirs levis-acces-loisirs",
    photo: "waterloo-ontario-renovates grt-affordable-transit london-ontario-renovates windsor-affordable-pass windsor-recreation-assistance hamilton-fare-assist brampton-activeassist ssah parking-placard reddeer-fee-assistance strathcona-subsidy bc-dental-supplement bc-fuel-tax-refund-disabilities vancouver-leisure-access surrey-leisure-access saanich-life coquitlam-far kamloops-arch niagara-transit-benefit-pass halton-split abbotsford-prc-subsidy abbotsford-specialized-access nanaimo-leap prince-george-lap drayton-valley-recreation-fee-assistance belleville-recreation-fee-assistance cornwall-fair campbell-river-life colwood-langford-life cranbrook-leisure-access duncan-leisure-access port-moody-leisure-access prince-rupert-recreation-access squamish-recreation-access cornwall-community-bus-pass morinville-wrap on-odsp-health-benefits sk-autism-individualized-funding nl-child-care-subsidy st-johns-children-recreation-subsidy st-johns-adult-recreation-subsidy corner-brook-free-transit-pass qc-objectif-emploi quebec-equimobilite halifax-recreation-access hvmp mission-play-pass slave-lake-leap barrie-cnib-free-transit sudbury-gova-disability-fare sherbrooke-solidarite-transport",
    anyId: "on-parking-permit bc-disability-assistance-pwd bc-csg-students-disabilities chestermere-community-access-program strathmore-community-access-card peterborough-ow-odsp-transit-pass high-river-community-access-program nelson-rdck-leisure-access saskatoon-accessible-parking-permit-subsidy peace-river-taxi-pass timmins-reduced-transit-fare vernon-affordable-access",
    sin: "grt-affordable-transit odsp dtc cdb-adult rdsp bc-fair-pharmacare bc-disability-assistance-pwd bc-bus-pass bc-csg-students-disabilities bc-workbc-employment-services bc-property-tax-deferment-disabilities on-healthy-smiles on-ontario-works on-seniors-dental on-oesp bc-income-assistance sk-said sk-income-support sk-employment-incentive sk-autism-individualized-funding mb-prenatal-benefit nb-social-assistance ns-seniors-pharmacare ns-family-pharmacare ns-harp ns-seniors-care-grant ns-seniors-property-tax-rebate ns-rent-supplement ns-public-housing pe-caregiver-benefit ei-sickness oas-gis oas-allowance oas-allowance-survivor",
    birth: "waterloo-ontario-renovates ssah odsp bc-autism-funding-under-6 bc-autism-funding-6-18 niagara-transit-benefit-pass chatham-kent-affordable-bus-pass high-river-community-access-program on-ontario-works bc-safer ab-seniors-benefit montreal-transport-adapte laval-transport-adapte sherbrooke-transport-adapte pickering-snow-clearing-program",
    citizenship: "waterloo-ontario-renovates grt-affordable-transit london-ontario-renovates mississauga-activeassist ssah odsp cdb-adult aish adap dres ramp strathcona-subsidy burnaby-fair-play niagara-transit-benefit-pass halton-split abbotsford-prc-subsidy banff-access-program edson-leisure-assist strathmore-community-access-card chatham-kent-affordable-bus-pass on-ontario-works bc-rental-assistance-program bc-safer ns-public-housing ns-child-care-subsidy pe-social-assistance gatineau-echo saguenay-tarification-sociale",
    indian: "ssah lloydminster-recreation-access",
    health: "windsor-affordable-pass windsor-recreation-assistance hamilton-fare-assist trillium-drug-program ssah on-adp odsp aadl adult-health-benefit child-health-benefit bc-fair-pharmacare bc-msp-supplementary-benefits bc-pharmacare-plan-c bc-fnha-health-benefits bc-healthy-kids bc-autism-funding-under-6 bc-autism-funding-6-18 bc-optical-supplement bc-at-home-medical bc-dental-supplement niagara-transit-benefit-pass strathmore-community-access-card chatham-kent-affordable-bus-pass courtenay-comox-rap-leap high-river-community-access-program on-ontario-works on-drug-benefit on-home-community-care on-odsp-health-benefits ab-seniors-dental-optical sk-said sk-income-support sk-employment-incentive sk-sail sk-supplementary-health sk-family-health-benefits sk-autism-individualized-funding sk-cochlear-processor nb-social-assistance nb-prescription-drug-program nb-extra-mural nb-health-services-equipment ns-income-assistance ns-caregiver-benefit ns-seniors-pharmacare ns-family-pharmacare ns-childrens-oral-health ns-seniors-wheelchair-loan pe-caregiver-benefit nl-dental-programs qc-aides-visuelles qc-appareils-deficience-physique montreal-transport-adapte laval-transport-adapte sherbrooke-transport-adapte qc-protheses-oculaires qc-services-dentaires qc-services-optometriques nt-extended-health-benefits nt-medical-travel nu-extended-health-benefits nu-medical-travel",
    medical: "passport-program ssah ontario-autism-program cpp-disability excise-gasoline-tax-refund disability-supports-deduction medical-expense-tax-credit canada-caregiver-credit aish adap pdd fscd parking-placard bc-pwd-designation bc-pharmacare-plan-p bc-medical-transportation handydart-translink handydart-bctransit bc-disability-assistance-pwd bc-autism-funding-under-6 bc-autism-funding-6-18 bc-cy-disability-benefit bc-monthly-nutritional-supplement sparc-parking-permit bc-medical-equipment-devices bc-at-home-medical bc-at-home-saet bc-clbc bc-csg-students-disabilities bc-additional-home-owner-grant bc-raha bc-fuel-tax-refund-disabilities bc-property-tax-deferment-disabilities abbotsford-specialized-access on-dso-adult-services bc-nursing-support-services bc-ppmb bc-hearing-supplements ab-income-support ab-seniors-special-needs-assistance sk-autism-individualized-funding sk-adaptations-for-independence sk-accessible-parking mb-childrens-disability-services mb-community-living-disability-services mb-primary-caregiver-tax-credit mb-residential-adaptations brandon-access-transit nb-accessible-parking nb-preschool-autism nb-health-services-equipment nb-hearing-aid-program ns-housing-repair-accessibility ns-accessible-parking pe-renovation-persons-disabilities pe-accessability-supports pe-seniors-hearing-aid pe-accessible-parking nl-health-related-services nl-home-modification nl-accessible-parking nl-mtap st-johns-attendant-pass corner-brook-cbt-link nl-dental-programs qc-solidarite-sociale qc-aides-auditives qc-appareils-deficience-physique qc-aides-elimination qc-aides-vie-quotidienne qc-triporteurs qc-ambulateurs qc-tricycles qc-chaussures-orthetiques qc-transport-hebergement qc-prestations-speciales qc-besoins-particuliers-adultes qc-besoins-particuliers-jeunes qc-prets-bourses-dfm trois-rivieres-transport-adapte qc-carte-accompagnement-autocar qc-protheses-oculaires qc-lunettes-enfants halifax-access-a-bus hvmp riverview-access-transit ajax-snow-removal-program pickering-snow-clearing-program guelph-mobility-services sault-ste-marie-parabus thunder-bay-discount-lift-pass saguenay-transport-adapte levis-transport-adapte drummondville-transport-adapte granby-transport-adapte ei-sickness ei-caregiving veterans-disability nt-mobility-modifications nt-property-tax-relief nt-student-disability-grants",
    deposit: "odsp cdb-adult on-ontario-works bc-income-assistance bc-rental-assistance-program bc-safer ab-seniors-benefit ab-sharp sk-said sk-income-support sk-employment-incentive sk-autism-individualized-funding sk-personal-care-home-benefit mb-child-benefit mb-55-plus pe-caregiver-benefit pe-accessability-supports pe-social-assistance qc-prets-bourses-dfm qc-credit-solidarite ei-sickness oas-gis oas-allowance oas-allowance-survivor",
    bank: "waterloo-ontario-renovates windsor-affordable-pass windsor-recreation-assistance strathcona-subsidy bc-disability-assistance-pwd niagara-transit-benefit-pass chestermere-community-access-program drayton-valley-recreation-fee-assistance cranbrook-leisure-access high-river-community-access-program morinville-wrap on-ontario-works bc-rental-assistance-program ab-income-support sk-said sk-personal-care-home-benefit moose-jaw-discounted-monthly-pass pe-accessability-supports pe-social-assistance pe-seniors-hearing-aid",
    dtc: "cdb-adult child-disability-benefit rdsp cwb-disability bc-home-reno-tax-credit vancouver-leisure-access surrey-leisure-access maple-ridge-access-pass-disability bc-subsidized-housing nl-disability-benefit qc-deficience-grave-prolongee qc-prime-travail-adaptee thunder-bay-discount-lift-pass",
    representative: "bc-fuel-tax-refund-disabilities ns-seniors-property-tax-rebate sk-personal-care-home-benefit nihb jordans-principle",
  };
  // Each kind of paper points at one section of the documents page. In order of the page.
  const DOC_TYPES = {
    noa: { section: "tax-notice", en: "Notice of assessment", fr: "Avis de cotisation" },
    income: { section: "tax-notice", en: "Notice of assessment (one option)", fr: "Avis de cotisation (une option)" },
    address: { section: "address", en: "Proof of address", fr: "Preuve d’adresse" },
    photo: { section: "photo-id", en: "Photo ID", fr: "Pièce d’identité avec photo" },
    anyId: { section: "photo-id", en: "ID", fr: "Pièce d’identité" },
    sin: { section: "sin", en: "Social Insurance Number (SIN)", fr: "Numéro d’assurance sociale (NAS)" },
    birth: { section: "birth-certificate", en: "Birth certificate or proof of age", fr: "Certificat de naissance ou preuve d’âge" },
    citizenship: { section: "status-papers", en: "Citizenship or immigration papers", fr: "Documents de citoyenneté ou d’immigration" },
    indian: { section: "status-papers", en: "Certificate of Indian Status", fr: "Certificat de statut d’Indien" },
    health: { section: "health-card", en: "Health card", fr: "Carte d’assurance maladie" },
    medical: { section: "medical-form", en: "Medical form", fr: "Formulaire médical" },
    deposit: { section: "bank-details", en: "Bank details", fr: "Renseignements bancaires" },
    bank: { section: "bank-details", en: "Bank statements", fr: "Relevés bancaires" },
    dtc: { section: "dtc-proof", en: "Disability Tax Credit proof", fr: "Preuve du crédit d’impôt pour personnes handicapées" },
    representative: { section: "helper-consent", en: "Someone to act for you", fr: "Quelqu’un pour agir en votre nom" },
  };
  const DOC_HELP_TITLE = { en: "Help getting these papers", fr: "Aide pour obtenir ces documents" };

  const sets = Object.fromEntries(Object.entries(DOC_IDS).map(([type, list]) => [type, new Set(list.split(" "))]));
  // One entry per page section, so a guide never lists the same place twice.
  const docTypesFor = id => {
    const found = new Map();
    for (const [type, info] of Object.entries(DOC_TYPES)) {
      if (sets[type].has(id) && !found.has(info.section)) found.set(info.section, { type, ...info });
    }
    return [...found.values()];
  };

  /* The compact expander under a guide's documents list: links only. */
  function docHelpHtml(id, { lang = "en", app = false } = {}) {
    const types = docTypesFor(id);
    if (!types.length) return "";
    const l = lang === "fr" ? "fr" : "en";
    const rows = types.map(x => ui.action({ href: `/guides/documents#topic-${x.section}`, title: x[l], attrs: app ? `data-open-topic="documents" data-topic-section="${x.section}"` : "" }));
    return ui.more({ title: DOC_HELP_TITLE[l], body: ui.actions(rows), cls: "doc-help" });
  }

  /* Shared building blocks for guides and topic pages (styles: "Kit" in v2.css). Callers
     pass text that is already escaped. `attrs` is a ready attribute string. */
  const uiIcons = {
    arrow: "M5 12h14M13 6l6 6-6 6", out: "M14 4h6v6M20 4l-9 9M18 14v5H5V6h5", clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18",
    phone: "M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3", mail: "M4 5h16v14H4zM4 7l8 6 8-6",
    pen: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", scale: "M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z", list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
    move: "M4 12h16M14 6l6 6-6 6M4 5v14", person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0", money: "M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5",
  };
  /* Long guide text. Sentences come back exactly as written (sentences(x).join("") === x), and
     it only splits where it is sure: not after an abbreviation, a single letter or a list number,
     and not inside brackets or a link. */
  // These are boolean tests: consuming a leading boundary character does not change the result.
  const ABBREVIATION = /(?:^|[^\p{L}\p{N}])(?:\p{L}|(?:\p{L}{1,3}\.)+\p{L}{1,3}|Nos?|Dr|Ste?|Mrs?|Ms|Mt|Jr|Sr|Mme|Prof|Rev|Gov|vs|arts?|etc|approx|apt|ave|blvd|inc|ltd|corp|co|par|al|ex|env|av|boul|tél|sec|ss|pp)\.$/iu;
  // A sentence with a number or one of these may limit who can get something, or by when.
  // It is never hidden.
  const LIMIT = /\d|(?:^|[^\p{L}])(?:eligib\p{L}*|qualif\p{L}*|residents?|income|cut[- ]?off|need(?:ed|s)?|available (?:to|for)|who|aged?|ages|approv\p{L}*|admissib\p{L}*|résident\p{L}*|revenu\p{L}*|âgée?s?|ans|not|no|never|none|nor|neither|cannot|must|only|except|unless|before|after|within|until|deadlines?|limit(?:s|ed)?|exclud\p{L}*|ineligible|require[sd]?|needs? to|at least|at most|maximum|minimum|under|over|up to|if|expires?|ne|pas|jamais|aucune?|sauf|seulement|uniquement|doit|doivent|devez|avant|après|délais?|jusqu|au moins|au plus|moins de|plus de|limite|exclu\p{L}*|inadmissible|si)(?!\p{L})|n['’]t(?!\p{L})|(?:^|[^\p{L}])(?:n['’]|s['’]il)/iu;
  const plain = text => String(text).replace(/<[^>]+>/g, "");
  function sentences(text) {
    const out = [], breaks = /[.!?]["”’»)]*\s+(?=["“‘«(]?\s?[\p{Lu}\p{N}$])/gu;
    let start = 0, m;
    while ((m = breaks.exec(text))) {
      const end = m.index + m[0].length, upTo = text.slice(0, end), head = upTo.trimEnd(), count = re => (upTo.match(re) || []).length;
      if (ABBREVIATION.test(head) || /^\s*\d+\.$/.test(text.slice(start, end).trimEnd())) continue;
      if (count(/\(/g) > count(/\)/g) || count(/<a[\s>]/g) > count(/<\/a>/g) || upTo.lastIndexOf("<") > upTo.lastIndexOf(">")) continue;
      out.push(text.slice(start, end));
      start = end;
    }
    out.push(text.slice(start));
    return out;
  }
  /* Text over 260 characters. A purely explanatory remainder goes behind "Read the rest"; anything
     with a limit or a deadline stays visible as short paragraphs. `inline` is for inside an <li>:
     short text comes back bare. `row` + `state` remember an opened remainder across re-renders. */
  function prose(text, { cls = "", attrs = "", esc = x => x, more = "Read the rest", inline = false, hide = true, over = 260, row = "", state = null } = {}) {
    const p = part => `<p${cls ? ` class="${cls}"` : ""}${attrs}>${esc(part.trim())}</p>`;
    const parts = plain(text).length > over ? sentences(String(text)) : [];
    if (parts.length < 2) return inline ? esc(text) : `<p${cls ? ` class="${cls}"` : ""}${attrs}>${esc(text)}</p>`;
    const size = list => plain(list.join("")).trim().length;
    let n = 1;
    while (n < parts.length && size(parts.slice(0, n + 1)) <= 200) n++;
    const rest = parts.slice(n);
    if (hide && rest.length && size(rest) > 60 && !rest.some(part => LIMIT.test(plain(part)))) {
      const lead = parts.slice(0, n).join("");
      const hash = [...String(text)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
      const key = row ? `${row}:rest-${hash}` : "";
      const about = plain(lead).split(/\s+/).slice(0, 6).join(" ");
      return `${p(lead)}\n<details class="k-rest"${key ? ` data-row="${key}"` : ""}${key && state && state.get(key) ? " open" : ""}><summary>${more}<span class="sr-only">: ${esc(about)}…</span></summary>${p(rest.join(""))}</details>`;
    }
    const groups = [];
    for (const part of parts) {
      const last = groups[groups.length - 1];
      if (last && last.length < 2 && size([...last, part]) <= 220) last.push(part);
      else groups.push([part]);
    }
    return groups.map(group => p(group.join(""))).join("\n");
  }

  const ui = {
    sentences,
    prose,
    icon: name => `<svg class="k-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${uiIcons[name] || uiIcons.arrow}"/></svg>`,
    // A next step: the whole row is the link.
    action: ({ href, title, hint = "", icon = "list", attrs = "", main = false }) => `<li><a class="k-act${main ? " main" : ""}" href="${href}"${attrs ? ` ${attrs}` : ""}>${ui.icon(icon)}<span class="k-act-t"><span>${title}</span>${hint ? `<small>${hint}</small>` : ""}</span>${ui.icon(/^https?:/.test(href) ? "out" : "arrow")}</a></li>`,
    actions: rows => rows.length ? `<ul class="k-acts">${rows.join("")}</ul>` : "",
    // One numbered card. `due` is the deadline: the fact people need first.
    step: ({ label, title, due = "", dueLabel = "", body = "" }) => `<li class="k-step"><p class="k-step-n">${label}</p><p class="k-step-t">${title}</p>${due ? `<p class="k-due">${ui.icon("clock")}<span><span class="k-due-l">${dueLabel}</span> <strong>${due}</strong></span></p>` : ""}${body}</li>`,
    steps: rows => `<ol class="k-steps">${rows.join("")}</ol>`,
    // Tap-size buttons for phone, email and web.
    button: ({ href, text, icon = "arrow", main = false, attrs = "" }) => `<a class="k-btn${main ? " main" : ""}" href="${href}"${attrs ? ` ${attrs}` : ""}>${ui.icon(icon)}<span>${text}</span></a>`,
    tag: text => `<span class="k-tag">${text}</span>`,
    // A closed row in a list of rows. `heading` is the level of its title.
    more: ({ title, hint = "", body, heading = 3, headingAttrs = "", id = "", cls = "", open = false }) => `<details class="k-more${cls ? ` ${cls}` : ""}"${id ? ` id="${id}"` : ""}${open ? " open" : ""}><summary><h${heading} class="k-more-t"${headingAttrs}>${title}</h${heading}>${hint ? `<span class="k-more-h">${hint}</span>` : ""}</summary><div class="k-more-b">${body}</div></details>`,
    // Label and value pairs, e.g. program: rule.
    pairs: rows => `<dl class="k-pairs">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`,
  };

  const IDS = Object.keys(META);
  const inSeason = (season, isoDay) => !!season && isoDay >= season.from && isoDay <= season.to;
  return { MODULES, ui, META, IDS, APPEAL_KEYS, PAYMENT_KEYS, MOVING_IDS, movingLinkHtml, HELPING_IDS, helpingLinkHtml, TICK_IDS, DOC_IDS, DOC_TYPES, DOC_HELP_TITLE, docTypesFor, docHelpHtml, inSeason };
});
