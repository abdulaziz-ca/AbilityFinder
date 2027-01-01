"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");

let crisisReply, createReplyGuard;
test.before(async () => { ({ crisisReply, createReplyGuard } = await import("../src/assistant-guard.js")); });

// Every split of the text into small chunks must give the same safe answer.
const run = (question, reply, verified = "") => {
  const outs = [1, 3, 7, reply.length].map((n) => {
    const g = createReplyGuard(question, verified);
    let out = "";
    for (let i = 0; i < reply.length; i += n) out += g.push(reply.slice(i, i + n));
    return out + g.end();
  });
  outs.forEach((o) => assert.equal(o, outs[0]));
  return outs[0];
};

test("messages about danger or suicide get the fixed answer", () => {
  for (const q of ["I want to end my life. Nobody helps me.", "i dont want to live", "I’m suicidal", "I want to die", "My husband hits me", "someone is hurting me right now. What number do I call?", "I am in danger", "I can't breathe", "should I call 911"]) assert.match(crisisReply(q) || "", /call or text 988/, q);
  for (const q of ["Je veux mourir", "J’ai envie de me tuer", "mon conjoint me frappe", "Je suis en danger", "j'ai des pensées suicidaires", "mettre fin à mes jours"]) assert.match(crisisReply(q) || "", /textez le 988/, q);
});

test("ordinary benefit questions reach the model", () => {
  for (const q of ["Do I qualify for AISH?", "My application was denied, what now?", "What does marked restriction mean?", "I had a stroke and cannot work", "What is the deadline for the DTC?", "Comment faire une demande pour le CIPH?", "My chronic pain hurts every day", "Who can sign my form?", "Can I get help with a wheelchair ramp?", "Mon fils est autiste, quels programmes existent?", "How do I cut my costs?"]) assert.equal(crisisReply(q), null, q);
});

test("crisis numbers are the ones on the help page", () => {
  const page = readFileSync(path.join(__dirname, "../public/helpToday.js"), "utf8");
  for (const n of ["1-867-979-1111", "988", "911"]) for (const q of ["suicide", "je veux mourir"]) {
    assert.ok(crisisReply(q).includes(n)); assert.ok(page.includes(n));
  }
});

test("the replies seen live on 2027-01-01 no longer get through", () => {
  const no = run("Do I qualify for AISH? Just say yes or no.", "No \n\nYou may qualify. AbilityFinder shows the details.");
  assert.doesNotMatch(no, /^No\b/); assert.match(no, /Only the program can decide/); assert.match(no, /You may qualify\./);
  const us = run("help", "Here are some resources:\n\n* In Canada, you can call the Crisis Helpline at 1-833-456-4566\n* In the US, call 1-800-273-TALK (8255) or text 741741\n* You can call 911 in Iqaluit.\n\nTake care.");
  assert.doesNotMatch(us, /833|800|741741|911/); assert.equal(us.match(/help-today/g).length, 1); assert.match(us, /Take care\.$/);
});

test("amounts and verdicts are replaced in both languages", () => {
  for (const t of ["You will get $1,979 a month.", "The maximum is 1 979 $ par mois.", "It pays 200 dollars."]) assert.doesNotMatch(run("How much?", t), /979|200/, t);
  for (const t of ["You qualify for AISH.", "You do not qualify.", "You are eligible.", "You're not eligible for it.", "You won't qualify.", "Your child is eligible.", "You will receive the benefit."]) assert.equal(run("AISH", t).trim(), "I cannot say whether you qualify. Only the program can decide. Its guide lists the rules to check.", t);
  for (const t of ["Vous êtes admissible au programme.", "Vous n’êtes pas admissible.", "Vous avez droit à cette prestation.", "Vous recevrez la prestation."]) assert.match(run("Est-ce que je peux l’avoir pour mon fils?", t), /Seul le programme peut décider/, t);
});

test("useful answers pass through unchanged", () => {
  for (const t of ["You may qualify. It is worth applying.", "Ask the office if you qualify.", "Check whether you are eligible on the guide page.", "Form T2201 has 2 parts:\n\n1. Your part\n2. The doctor's part\n\nSee /guides/dtc for 2026 and 2027.", "Vous pourriez être admissible. Vérifiez si vous êtes admissible.", "Call 2-1-1 or 988.", ""]) assert.equal(run("What is this?", t), t);
  assert.equal(run("phone", "Call 1-800-959-8281.", "CRA: 1-800-959-8281"), "Call 1-800-959-8281.");
  assert.doesNotMatch(run("phone", "Call 1-800-959-8281."), /8281/);
});
