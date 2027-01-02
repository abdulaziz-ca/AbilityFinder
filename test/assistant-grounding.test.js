"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const {
  assertGroundingNarrativeSafe,
  prohibitedGroundingMatches,
  redactGroundingNarrative,
} = require("../scripts/benefits-context-safety");

const ROOT = path.join(__dirname, "..");

function generatedContext() {
  const source = fs
    .readFileSync(path.join(ROOT, "src", "benefits-context.js"), "utf8")
    .replace(/\bexport const /g, "globalThis.");
  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context);
  return context;
}

function loadWorkerForTest(generated = generatedContext(), logger = console) {
  let source = fs.readFileSync(path.join(ROOT, "src", "index.js"), "utf8");
  source = source
    .replace(
      /import\s*\{[\s\S]*?\}\s*from\s*"\.\/benefits-context\.js";/,
      "const { BENEFIT_SEARCH, BENEFIT_DETAILS, BENEFITS_SCOPE, PRACTITIONER_FORM_CONTEXT } = globalThis.__benefits;"
    )
    .replace(
      /import\s*\{\s*runLinkCheck,\s*REPORT_KEY\s*\}\s*from\s*"\.\/link-check\.js";/,
      "const { runLinkCheck, REPORT_KEY } = globalThis.__linkCheck;"
    )
    // The real guard, loaded in place of its import.
    .replace(
      /import\s*\{\s*createReplyGuard,\s*crisisReply\s*\}\s*from\s*"\.\/assistant-guard\.js";/,
      () => fs.readFileSync(path.join(ROOT, "src", "assistant-guard.js"), "utf8").replace(/\bexport function /g, "function ")
    )
    .replace(/\bexport default\s*\{/, "globalThis.__worker = {");

  const context = {
    __benefits: generated,
    __linkCheck: { runLinkCheck: async () => {}, REPORT_KEY: "test-report" },
    console: logger,
    Headers,
    ReadableStream,
    Request,
    Response,
    TextDecoder,
    TextEncoder,
    URL,
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return Object.assign(context.__worker, {
    prompt: vm.runInContext("buildSystemPrompt", context),
    retrieve: vm.runInContext("retrieveMatches", context),
  });
}

test("grounding redaction covers money, percentages, age limits, cutoffs, and phone numbers", () => {
  const unsafe = [
    "$2,450.40 per year",
    "CAD 200",
    "£20",
    "twenty Canadian dollars",
    "75%",
    "75 / 50 / 25%",
    "twenty per cent",
    "half-price",
    "under 18",
    "age sixteen",
    "19+",
    "ages 6-18",
    "18th birthday",
    "income under 45,000",
    "1-800-555-0199",
    "dial 2-1-1",
    "2 450,40 $ CA par an",
    "35,5 pour cent",
    "moins de 19 ans",
    "revenu net inférieur à 35 000",
  ].join(" · ");

  const redacted = redactGroundingNarrative(unsafe);
  assert.deepEqual(prohibitedGroundingMatches(redacted), []);
  assert.match(redacted, /\[amount — see the guide\]/);
  assert.match(redacted, /\[percentage — see the guide\]/);
  assert.match(redacted, /\[age limit — see the guide\]/);
  assert.match(redacted, /\[cutoff — see the guide\]/);
  assert.match(redacted, /\[phone — see the guide\]/);
  assert.doesNotMatch(redacted, /75\s*\/\s*50|2-1-1|%|2 450|35,5|19 ans|35 000/);
});

test("the safety assertion fails closed when prohibited facts survive", () => {
  assert.throws(
    () => assertGroundingNarrativeSafe("Recipients receive $200 and must be under 18.", "fixture"),
    /fixture contains prohibited numeric or contact facts/
  );
});

test("generated narrative grounding contains no prohibited numeric or contact facts", () => {
  const generated = generatedContext();

  assert.equal(Object.keys(generated.BENEFIT_SEARCH).length, generated.BENEFIT_COUNT);
  for (const [id, [name, place, category, guide]] of Object.entries(generated.BENEFIT_SEARCH)) {
    assertGroundingNarrativeSafe(`${name} ${place} ${category}`, `${id} catalogue`);
    assert.ok(!guide || /^[a-z0-9-]+$/.test(guide));
  }
  for (const [id, detail] of Object.entries(generated.BENEFIT_DETAILS)) {
    assertGroundingNarrativeSafe(detail.text, `${id} detail`);
    if (detail.phone) {
      assert.equal(typeof detail.phone, "string");
      assert.ok(detail.phone.trim(), `${id} contact is an explicit typed field`);
      assert.doesNotMatch(detail.text, new RegExp(detail.phone.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
  }
});

const PROVINCES = ["Alberta", "British Columbia", "Ontario", "Saskatchewan", "Manitoba", "New Brunswick", "Nova Scotia", "Prince Edward Island", "Newfoundland and Labrador", "Quebec", "Yukon", "Northwest Territories", "Nunavut"];
const user = (content) => ({ role: "user", content });
const MATCH_HEADER = "## MATCHED PROGRAMS (name, place, guide ID if published)";

test("assistant scope includes every live province and says the territories have few city listings", () => {
  const generated = generatedContext();
  assert.deepEqual(Array.from(generated.BENEFITS_SCOPE.provinces), PROVINCES);
  const worker = loadWorkerForTest(generated);
  const scope = worker.prompt([user("Hello")]).match(/^Scope: (.+)$/m)[1];
  for (const province of PROVINCES) assert.ok(scope.includes(province), province);
  assert.match(scope, /listed cities/);
  assert.match(scope, /territories.*territorial programs and only a few city programs/);
  assert.match(scope, /Federal programs across Canada/);
});

test("Worker sends the national scope and only redacted, relevant catalogue rows to AI", async () => {
  const worker = loadWorkerForTest();
  let requestOptions;
  const aiStream = aiChunks('data: {"response":"Please open the guide."}\n\n', "data: [DONE]\n\n");
  const env = {
    AI: {
      async run(_model, options) {
        requestOptions = options;
        return aiStream;
      },
    },
    ASK_LIMIT: { async limit() { return { success: true }; } },
    ASSETS: { async fetch() { return new Response("asset"); } },
  };
  const request = new Request("https://abilityfinder.ca/api/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "CF-Connecting-IP": "192.0.2.1",
      "Origin": "https://abilityfinder.ca",
    },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Does AbilityFinder cover British Columbia?" }],
    }),
  });

  const response = await worker.fetch(request, env);
  const body = await response.text();
  const system = requestOptions.messages[0].content;
  const catalogue = system.split(MATCH_HEADER)[1];

  assert.equal(response.status, 200);
  assert.match(body, /Please open the guide\./);
  for (const province of PROVINCES) assert.ok(system.includes(province), province);
  assert.match(system, /Never say a program or province does not exist or is not covered because it is missing here/);
  assert.doesNotMatch(system, /## VERIFIED PRACTITIONER FORMS/);
  assert.match(catalogue, /\[British Columbia\] \| /);
  // Slugs are opaque link IDs, not facts. The exact ID must survive for its URL.
  assertGroundingNarrativeSafe(catalogue.replace(/ \| [a-z0-9-]+$/gm, ""), "Worker catalogue prompt");
  assert.ok(system.length <= 9000);
  assert.ok(catalogue.trim().split("\n").length <= 24);
});

test("bilingual retrieval uses names, aliases, categories and local everyday terms", () => {
  const worker = loadWorkerForTest();
  const cases = [
    ["bus pass in Winnipeg", "winnipeg-winnpass"],
    ["Can I get help paying rent in Halifax, Nova Scotia?", "ns-rent-supplement"],
    ["Hearing aids in Ontario", "on-adp"],
    ["Help with my teeth in PEI", "pe-dental-care"],
    ["Un autobus adapté à Montréal", "montreal-transport-adapte"],
    ["Un fauteuil roulant en Ontario", "on-adp"],
    ["CIPH au Québec", "dtc"],
    ["Emploi à Terre-Neuve-et-Labrador", "nl-moving-into-workforce"],
    ["Mes dents au Yukon", "canadian-dental-care-plan"],
  ];
  for (const [question, id] of cases) {
    const hits = worker.retrieve([user(question)]);
    assert.ok(hits.details.some(hit => hit.id === id), `${question}: ${hits.details.map(hit => hit.id).join(", ")}`);
    assert.ok(hits.details.length <= 2);
    assert.ok(hits.matches.length <= 24);
  }
  const territory = worker.retrieve([user("Mes dents au Yukon")]);
  assert.ok(territory.matches.every(hit => ["Federal", "Yukon"].includes(hit.place)));
  assert.ok(territory.matches.some(hit => hit.id === "canadian-dental-care-plan"));
  const city = worker.retrieve([user("bus pass in Winnipeg")]);
  assert.equal(city.details[0].id, "winnipeg-winnpass");
});

// [user turn(s), required details in order (null = no detail), forbidden everywhere,
// optional name-only reference]. These run against the generated production catalogue.
const retrievalCases = [
  ["I moved from Ontario to Nunavut. What income assistance is there?", ["nu-income-assistance"], ["odsp", "on-ontario-works"]],
  ["I moved from Nunavut to Ontario. What income assistance is there?", ["odsp"], ["nu-income-assistance"]],
  ["Should I apply for income support in Calgary?", ["ab-income-support"], ["nl-income-support", "odsp"]],
  ["Should I apply for income support in Halifax?", ["ns-income-assistance"], ["nl-income-support", "ab-income-support"]],
  ["How do I apply for ODSP in Alberta?", ["ab-income-support"], ["on-ontario-works"], ["odsp", "Ontario"]],
  [["Can I apply for AISH in Alberta?", "What about in Ontario?"], ["odsp"], ["aish", "ab-income-support"]],
  ["Accessible transit options in Vancouver?", ["handydart-translink"], ["handydart-bctransit", "taxi-saver-bctransit", "surrey-leisure-access"]],
  ["Bus pass in London, ON?", ["london-income-transit-pass"], ["chatham-kent-affordable-bus-pass", "peterborough-ow-odsp-transit-pass"]],
  ["Autobus à Saint John", ["saint-john-accessible-transit"], ["dieppe-accessible-transit", "st-johns-gobus"]],
  ["Wheelchair help in Whitehorse", null, ["ns-seniors-wheelchair-loan", "on-adp"]],
  ["Dentiste pour mon enfant à Montréal", ["qc-services-dentaires", "canadian-dental-care-plan"], ["qc-supplement-enfant-handicape", "qc-sehnse", "child-disability-benefit"]],
  ["Fauteuil roulant au Québec", ["qc-appareils-deficience-physique"], ["qc-aides-communication", "on-adp"]],
  ["How can an adult get hearing aids in Toronto?", ["on-adp"], ["acsd", "on-dso-adult-services", "dtc"]],
  ["Funding for a wheelchair in PE", null, ["pe-autism-funding", "charlottetown-pat-and-the-elephant", "on-adp"]],
  ["Student grants in Nunavut", ["nu-student-disability-grant"], ["csg-disability", "csg-dse"]],
  ["Student grants in NWT", null, ["csg-disability", "csg-dse"]],
  ["Student disability grants in Yellowknife", ["nt-student-disability-grants"], ["csg-disability", "csg-dse"]],
  ["Bourse étudiante pour personne handicapée à Iqaluit", ["nu-student-disability-grant"], ["csg-disability", "csg-dse"]],
  ["Des bourses d’études au Québec?", null, ["csg-disability", "csg-dse", "bc-csg-students-disabilities"]],
  ["Student grants in Whitehorse", ["csg-disability", "csg-dse"], ["bc-csg-services-equipment"]],
  ["Canada Student Grant for Students with Disabilities in Quebec", null, ["csg-disability", "csg-dse"]],
  ["Income support in St. John’s", ["nl-income-support"], ["ns-income-assistance", "ab-income-support"]],
  ["Soins à domicile à Charlottetown", ["pe-home-care"], ["ns-home-care", "mb-home-care", "sk-home-care"]],
  ["Caregiver benefit in Halifax", ["ns-caregiver-benefit"], ["nl-caregiver-benefit", "pe-caregiver-benefit"]],
  ["Caregiver benefit in Prince Edward Island", ["pe-caregiver-benefit"], ["ns-caregiver-benefit", "nl-caregiver-benefit"]],
  ["Home care in Winnipeg", ["mb-home-care"], ["ns-home-care", "pe-home-care", "sk-home-care"]],
  ["Child benefit in Manitoba", ["mb-child-benefit"], ["on-child-benefit", "nl-child-benefit"]],
  ["Bus pass in Saskatoon", ["saskatoon-low-income-bus-pass"], ["moose-jaw-discounted-monthly-pass"]],
  ["Un autobus à Moose Jaw", ["moose-jaw-discounted-monthly-pass"], ["saskatoon-low-income-bus-pass", "regina-paratransit"]],
  ["Aide sociale à Regina", ["sk-income-support"], ["nl-income-support", "aish"]],
  ["Hearing aids in New Brunswick", ["nb-hearing-aid-program"], ["pe-seniors-hearing-aid", "on-adp"]],
  ["Transport adapté à Dieppe", ["dieppe-accessible-transit"], ["saint-john-accessible-transit"]],
  ["Accessible transit in Dartmouth", ["halifax-access-a-bus"], ["sydney-access-a-bus"]],
  ["Bus pass in Sydney, Nova Scotia", ["ns-community-bus-pass"], ["halifax-affordable-transit-pass"]],
  ["Bus pass in Bridgewater", null, ["ns-community-bus-pass", "halifax-affordable-transit-pass"]],
  ["Transit pass in Stony Plain", ["sprucegrove-low-income-transit"], ["edmonton-fare-assistance", "calgary-fair-entry"]],
  ["Accessible transit options in Victoria", ["handydart-bctransit"], ["handydart-translink", "handycard-translink"]],
  ["Accessible transit in North Vancouver", ["handydart-translink"], ["handydart-bctransit", "taxi-saver-bctransit"]],
  ["Bus pass in Burnaby", ["bc-bus-pass"], ["handydart-bctransit", "taxi-saver-bctransit"]],
  ["Accessible transit in Waterloo", ["grt-mobilityplus"], ["durham-region-specialized-services", "saint-john-accessible-transit"]],
  ["Accessible transit in Wellesley", null, ["grt-mobilityplus", "grt-taxi-coupons"]],
  ["Bus pass in Niagara Falls", ["niagara-transit-benefit-pass"], ["durham-region-transit-assistance", "cornwall-community-bus-pass"]],
  ["Transit pass in Ajax, ON", ["durham-region-transit-assistance"], ["niagara-transit-benefit-pass"]],
  ["Transport adapté à Brossard", ["rtl-transport-adapte"], ["montreal-transport-adapte", "qc-besoins-particuliers-adultes"]],
  ["Transit pass in Ottawa", ["ottawa-access-pass"], ["niagara-transit-benefit-pass", "cornwall-community-bus-pass"]],
  ["Bus pass in Cornwall, PEI", null, ["cornwall-community-bus-pass", "on-adp"]],
  ["Bus pass in Cornwall, ON", ["cornwall-community-bus-pass"], ["ottawa-access-pass"]],
  ["Can I get a bus pass in Edmonton?", ["edmonton-fare-assistance"], ["calgary-fair-entry"]],
  ["Low income bus pass in Calgary", ["calgary-fair-entry"], ["edmonton-fare-assistance"]],
  [["How do I get a bus pass in Saskatoon?", "And in Winnipeg?"], ["winnipeg-winnpass"], ["saskatoon-low-income-bus-pass", "moose-jaw-discounted-monthly-pass"]],
  ["Dentiste au Yukon", ["yt-dental-program"], ["qc-services-dentaires", "pe-dental-care"]],
  ["Hearing aids in the Northwest Territories", null, ["on-adp", "nb-hearing-aid-program"]],
  ["What is Alberta Income Support in Ontario?", ["odsp"], ["nl-income-support"], ["ab-income-support", "Alberta"]],
  ["Home care in Nunavut", ["nu-home-care"], ["mb-home-care", "pe-home-care", "ns-home-care"]],
  ["Assured Income for the Severely Handicapped in Ontario", ["odsp"], ["ab-income-support"], ["aish", "Alberta"]],
  ["Can I use HandyDART (TransLink) in Victoria?", ["handydart-bctransit"], ["handycard-translink"], ["handydart-translink", "Metro Vancouver, British Columbia"]],
  ["Accessible transit across Waterloo Region", null, ["grt-mobilityplus", "grt-taxi-coupons"]],
  ["Des prestations pour mon enfant à Montréal?", null, ["on-child-benefit", "acsd"]],
];

test("bilingual service-area and exact-need retrieval across Canada", async t => {
  const generated = generatedContext();
  const worker = loadWorkerForTest(generated);
  for (const [turns, required, forbidden, reference] of retrievalCases) {
    await t.test([turns].flat().join(" / "), () => {
      const messages = [turns].flat().map(user);
      const { matches, details } = worker.retrieve(messages);
      const prompt = worker.prompt(messages);
      const shortlist = prompt.split(MATCH_HEADER)[1].trim();
      const ids = Array.from(details, row => row.id);
      if (required) {
        assert.deepEqual(ids.slice(0, required.length), required);
        for (const id of required) assert.ok(prompt.includes(`### ${generated.BENEFIT_SEARCH[id][0]} [`), id);
      } else {
        assert.deepEqual(ids, []);
        assert.doesNotMatch(prompt, /## VERIFIED DETAIL/);
      }
      for (const id of forbidden) {
        assert.ok(generated.BENEFIT_SEARCH[id], `Check the forbidden fixture ID: ${id}`);
        assert.ok(!matches.some(row => row.id === id) && !ids.includes(id), `${id} is not relevant here`);
        assert.ok(!shortlist.split("\n").some(line => line.endsWith(` | ${id}`)), id);
      }
      if (reference) {
        const [id, place] = reference;
        assert.ok(matches.some(row => row.id === id && row.reference));
        assert.ok(!ids.includes(id));
        assert.match(shortlist, new RegExp(`\\[Outside the requested area: ${place}\\] \\| ${id}$`, "m"));
      }
      assert.ok(prompt.length <= 9000);
    });
  }
});

test("warm assistant prompt construction stays below 1 ms per question", t => {
  const worker = loadWorkerForTest();
  const questions = retrievalCases.map(([turns]) => [turns].flat().map(user));
  for (let i = 0; i < 200; i++) worker.prompt(questions[i % questions.length]);
  const start = performance.now();
  for (let i = 0; i < 2000; i++) worker.prompt(questions[i % questions.length]);
  const average = (performance.now() - start) / 2000;
  t.diagnostic(`${average.toFixed(3)} ms per warm prompt`);
  assert.ok(average < 1);
});

test("unknown requests fall back to federal examples and Browse, not a claim of no coverage", () => {
  const worker = loadWorkerForTest();
  const messages = [user("Tell me about solar flares")];
  const system = worker.prompt(messages);
  assert.equal(system, worker.prompt(messages));
  assert.doesNotMatch(system, /## VERIFIED DETAIL/);
  assert.match(system, /site's Browse page or its questions/);
  assert.doesNotMatch(system, /isn't in AbilityFinder/);
  assert.match(system.split(MATCH_HEADER)[1], /\[Federal\] \| dtc/);
  assert.match(system.split(MATCH_HEADER)[1], /\[Federal\] \| cpp-disability/);
});

test("practitioner facts are injected only for form questions and follow-ups use prior user turns", () => {
  const worker = loadWorkerForTest();
  for (const question of ["Which doctor signs T2201?", "Quel médecin signe le formulaire T2201?"]) {
    const prompt = worker.prompt([user(question)]);
    assert.match(prompt, /## VERIFIED PRACTITIONER FORMS/);
    assert.match(prompt, /Disability Tax Credit certificate \(Form T2201\)/);
    assert.ok(prompt.length <= 9000);
  }
  const messages = [user("Disability Tax Credit"), { role: "assistant", content: "AISH" }, user("How do I apply?")];
  const prompt = worker.prompt(messages);
  assert.match(prompt, /### Disability Tax Credit/);
  assert.doesNotMatch(prompt, /### Assured Income|## VERIFIED PRACTITIONER FORMS|T2201/);
});

function ask(worker, run, messages = [user("What is the DTC?")]) {
  return worker.fetch(new Request("https://abilityfinder.ca/api/ask", {
    method: "POST", headers: { Origin: "https://abilityfinder.ca", "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  }), { ASK_LIMIT: { async limit() { return { success: true }; } }, AI: { run } });
}

const encode = text => new TextEncoder().encode(text);
const frame = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
function aiChunks(...chunks) {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encode(chunk));
      controller.close();
    },
  });
}

test("Cloudflare daily allocation, temporary capacity, and other failures have distinct codes before and during streaming", async () => {
  const worker = loadWorkerForTest();
  const daily = "The assistant has reached its free daily limit. It resets overnight. The benefit guides all still work.";
  const busy = "The assistant is busy right now. Please try again shortly.";
  const generic = "Something went wrong reaching the assistant. Please try again.";
  const dailyText = "You have used up your daily free allocation of 10,000 neurons";
  const busyText = "Capacity temporarily exceeded, please try again";
  for (const [error, code, before, during] of [
    [new Error(`${dailyText} (429, 3036)`), "daily_limit", daily, daily],
    [new Error(dailyText), "daily_limit", daily, daily],
    [{ code: 3036, message: "Allocation exceeded" }, "daily_limit", daily, daily],
    [new Error("Not enough neurons"), "daily_limit", daily, daily],
    [new Error(`${busyText} (429, 3040)`), "busy", busy, busy],
    [new Error(busyText), "busy", busy, busy],
    [{ code: 3040 }, "busy", busy, busy],
    [{ status: 429 }, "busy", busy, busy],
    [new Error("The operation timed out"), "busy", busy, busy],
    [new Error("Service unavailable"), "unavailable", busy, generic],
    [new Error("Daily quota exhausted"), "unavailable", busy, generic],
  ]) {
    const rejected = await ask(worker, async () => { throw error; });
    assert.equal(rejected.status, 503);
    assert.deepEqual(await rejected.json(), { error: before, code });

    const stream = await ask(worker, async () => new ReadableStream({ pull() { throw error; } }));
    assert.equal(stream.status, 200);
    assert.equal(await stream.text(), frame("error", { message: during, code }));
  }
  for (const [code, message, clientCode, copy] of [[3036, dailyText, "daily_limit", daily], [3040, busyText, "busy", busy]]) {
    const stream = await ask(worker, async () => aiChunks(`data: ${JSON.stringify({ errors: [{ code, message }] })}\n\n`));
    assert.equal(await stream.text(), frame("error", { message: copy, code: clientCode }));
  }
});

test("only the newest whole turns that fit are sent, and the latest question is preserved", async () => {
  const worker = loadWorkerForTest();
  const assistant = content => ({ role: "assistant", content });
  const max = char => char.repeat(2000);
  const question = user("?".repeat(1999) + "!");
  const over = [user("Alberta"), assistant(max("a")), user(max("b")), assistant(max("c")), question];
  const exact = [user(max("d")), user(max("e")), assistant(max("f")), question];
  const startsWithAssistant = [assistant("orphan"), ...over.slice(2)];
  for (const [submitted, expected] of [[over, over.slice(2)], [exact, exact], [startsWithAssistant, over.slice(2)], [[question], [question]]]) {
    let options;
    const res = await ask(worker, async (_model, input) => {
      options = input;
      return aiChunks("data: [DONE]\n\n");
    }, submitted);
    assert.equal(res.status, 200);
    await res.text();
    assert.equal(options.max_tokens, 600);
    assert.deepEqual(JSON.parse(JSON.stringify(options.messages.slice(1))), expected);
    assert.ok(options.messages.slice(1).reduce((sum, turn) => sum + turn.content.length, 0) <= 8000);
  }
});

test("a length-limited reply keeps its text and completes even without an upstream DONE marker", async () => {
  const worker = loadWorkerForTest();
  // The response must finish even if the upstream leaves its connection open.
  const stream = await ask(worker, async () => new ReadableStream({
    start(controller) {
      controller.enqueue(encode('data: {"response":"Partial answer","finish_'));
      controller.enqueue(encode('reason":"length"}\n'));
    },
  }));
  assert.equal(await stream.text(), frame("delta", { text: "Partial answer" }) + frame("done", { finish_reason: "length" }));
});

test("an answer is complete only when the model says so; a stream that just closes is an error", async () => {
  const worker = loadWorkerForTest();
  const read = async (...chunks) => (await ask(worker, async () => aiChunks(...chunks))).text();
  const cut = await read('data: {"response":"First, do not. Then"}\n\n');
  assert.ok(cut.endsWith(frame("error", { message: "Something went wrong reaching the assistant. Please try again.", code: "unavailable" })));
  assert.doesNotMatch(cut, /event: done/);
  // Either signal is enough, including one in a last line without a newline.
  for (const end of ["data: [DONE]\n\n", 'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n', "data: [DONE]"]) {
    assert.equal(await read('data: {"response":"Whole answer."}\n\n', end), frame("delta", { text: "Whole answer." }) + frame("done", {}), end);
  }
  // The last words can share a frame with the finish, in either format the model uses.
  const last = 'data: {"choices":[{"delta":{"content":"Final."},"finish_reason":"stop"}]}\n\n';
  assert.equal(await read(last), frame("delta", { text: "Final." }) + frame("done", {}));
  // An error frame after the finish changes nothing, in the same read or a later one.
  const late = 'data: {"error":"late"}\n\n';
  for (const chunks of [[last + late], [last, late]]) {
    assert.equal(await read(...chunks), frame("delta", { text: "Final." }) + frame("done", {}));
  }
  // A finished answer must not wait for the upstream to close its connection.
  let cancelled = false;
  const open = await ask(worker, async () => new ReadableStream({
    start(controller) { controller.enqueue(encode('data: {"response":"Whole answer.","finish_reason":"stop"}\n')); },
    cancel() { cancelled = true; },
  }));
  assert.equal(await open.text(), frame("delta", { text: "Whole answer." }) + frame("done", {}));
  assert.equal(cancelled, true);
});

test("cancelling the client stream cancels a pending upstream read without logging an error", async () => {
  const errors = [];
  const worker = loadWorkerForTest(generatedContext(), { error: (...args) => errors.push(args) });
  let started;
  const reading = new Promise(resolve => { started = resolve; });
  let upstreamCancel;
  let pulls = 0;
  const upstream = new ReadableStream({
    pull(controller) {
      if (++pulls === 1) controller.enqueue(encode('data: {"response":"First sentence. "}\n'));
      else {
        started();
        // Leave read() pending until cancellation.
        return new Promise(() => {});
      }
    },
    cancel(reason) {
      upstreamCancel = reason;
      throw new Error("Upstream already disconnected");
    },
  });
  const stream = await ask(worker, async () => upstream);
  const reader = stream.body.getReader();
  const first = await reader.read();
  assert.equal(new TextDecoder().decode(first.value), frame("delta", { text: "First sentence. " }));
  const pending = reader.read();
  await reading;
  await reader.cancel("visitor stopped");
  assert.equal(upstreamCancel, "visitor stopped");
  assert.deepEqual(await pending, { value: undefined, done: true });
  assert.deepEqual(errors, []);
  assert.equal(upstream.locked, false);
});

test("Worker preserves zero-valued fragmented AI tokens instead of dropping them", async () => {
  const generated = generatedContext();
  const worker = loadWorkerForTest(generated);
  const aiStream = aiChunks(
    'data: {"response":"Form T"}\n',
    'data: {"response":', '0}\n',
    'data: {"response":" is only an SSE fixture."}\n',
    "data: [DONE]\n\n",
  );
  const env = {
    AI: { async run() { return aiStream; } },
    ASK_LIMIT: { async limit() { return { success: true }; } },
    ASSETS: { async fetch() { return new Response("asset"); } },
  };
  const request = new Request("https://abilityfinder.ca/api/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Origin": "https://abilityfinder.ca",
    },
    body: JSON.stringify({ messages: [{ role: "user", content: "Which form?" }] }),
  });

  const response = await worker.fetch(request, env);
  const body = await response.text();

  // Text is released by whole sentence, so the fragments arrive joined.
  assert.match(body, /"Form T0 is only an SSE fixture\."/);
  assert.match(body, /event: done/);
});

test("everyday words find the local program: parking, glasses, power bills, home care, autism and ramps", () => {
  const { retrieve } = loadWorkerForTest(generatedContext());
  for (const [question, id] of [
    ["parking permit in Halifax", "ns-accessible-parking"],
    ["vignette de stationnement Québec", "qc-vignette-stationnement"],
    ["eye exam for my daughter in Fredericton", "nb-healthy-smiles-clear-vision"],
    ["help with electricity bill ontario", "on-oesp"],
    ["heating help PEI", "pe-home-energy-low-income"],
    ["my mom needs help at home in Winnipeg", "mb-home-care"],
    ["my son is autistic, we live in Moncton", "nb-preschool-autism"],
    ["ramp for my house in Regina", "sk-adaptations-for-independence"],
    ["my father needs a stair lift in Truro Nova Scotia", "ns-home-lift"],
    ["how do I appeal a CPP disability denial", "cpp-disability"],
  ]) assert.equal([...retrieve([{ role: "user", content: question }]).details][0]?.id, id, question);
});

test("the wizard's national-only wording restricts all assistant matches to federal programs", () => {
  const { retrieve } = loadWorkerForTest();
  const { t } = require("../public/i18n.js");
  const topic = user("What income assistance programs are available in Nunavut?");
  assert.ok(retrieve([topic]).matches.some(row => !row.federal));
  for (const label of [t("res.nationalOnly", "en"), "Canada wide", "national programs", t("res.nationalOnly", "fr")]) {
    for (const turns of [[user(label)], [topic, user(label)], [user(`${topic.content} ${label}`)]]) {
      const { matches, details } = retrieve(turns);
      assert.ok(matches.length, label);
      assert.ok([...matches, ...details].every(row => row.federal), label);
    }
  }
});

test("a federal-only question in a territory is not answered with territorial programs", () => {
  const found = JSON.stringify(loadWorkerForTest().retrieve([user("What federal income assistance programs are available in Nunavut?")]));
  assert.doesNotMatch(found, /"nu-/);
});
