// Safety around the assistant. The model is small and does not reliably follow
// its prompt: on 2027-01-01 it gave outdated and foreign crisis numbers and a
// flat "No" to an eligibility question. Nothing here relies on the prompt.
//
// 1. crisisReply: a message that may be about danger or suicide never reaches
//    the model. It gets a fixed answer whose numbers match public/helpToday.js.
// 2. createReplyGuard: model text is released one sentence at a time. A sentence
//    with an amount, an unverified phone number or a verdict is replaced.

const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019]/g, "'").toLowerCase().replace(/\s+/g, " ");

const CRISIS_EN = new RegExp([
  "suicid(?!e bereavement)", "\\bkms\\b", "\\b(?:kill|killing|harm|harming) (?:myself|herself|himself|themsel(?:f|ves)|yourself)\\b",
  "\\b(?:cutting myself|want(?:s)? to (?:hurt|cut) (?:myself|herself|himself)|(?:hurting|hurt) (?:herself|himself) on purpose)\\b",
  "\\b(?:took|taken|swallowed|taking) (?:too many|all (?:of )?(?:my|the|her|his)) (?:pills|meds|medication|tablets)\\b",
  "\\b(?:can't|cant|cannot) (?:go on|do this) any ?more\\b", "\\bwant it (?:all )?to be over\\b", "\\b(?:ending|end) it(?: all)?(?=$|[.,!?])",
  "\\bwish i (?:was|were) (?:dead|never born)\\b", "\\bwish i (?:wasn't|wasnt|weren't|werent) (?:here|alive)\\b", "\\bnothing (?:left )?to live for\\b", "\\bgoing to jump\\b", "\\bhang (?:myself|herself|himself)\\b",
  "\\b(?:wants?|wanna) (?:to )?die\\b", "\\bkill (?:me|her|him|us)\\b(?! with)", "\\b(?:slap|punch|kick|push|shov|grabb?|lock)(?:s|es|ed|ing)? me\\b",
  "\\btouch(?:es|ed|ing) me\\b", "\\b(?:been|was|got|being) raped\\b", "\\b(?:not|don't feel|dont feel|do not feel) safe (?:at home|with|here|in my)\\b", "\\b(?:i'm|im|i am) not safe\\b",
  "\\bbroke into my\\b", "\\b(?:won't|wont|will not|doesn't|doesnt) let me (?:leave|go out|call|eat)\\b", "\\bself[- ]?harm",
  "\\bend(?:ing)? (?:my|this) (?:own )?life\\b", "\\btak(?:e|ing) my (?:own )?life\\b",
  "\\b(?:want|wanna|going|wish)(?: to| i could)? die\\b", "\\bbetter off dead\\b", "\\bno reason to live\\b",
  "\\b(?:don't|dont|do not) want to (?:live|be alive|be here any ?more)\\b", "\\boverdos",
  "\\b(?:hit|hits|hitting|beat|beats|beating|attack|attacks|attacking|attacked|threaten|threatens|threatening|threatened|abuse|abuses|abusing|abused|hurt|hurts|hurting|raped|chok(?:es|ed|ing)|strangl(?:es|ed|ing)) me\\b",
  "\\bbeing (?:abused|beaten|attacked|threatened)\\b", "\\babusive (?:partner|husband|wife|boyfriend|girlfriend|spouse|parent|relationship|home|caregiver)\\b",
  "\\b(?:domestic|family|partner|spousal) (?:violence|abuse)\\b", "\\bsexual(?:ly)? (?:assault|abuse)", "\\b(?:afraid|scared) (?:of my (?:partner|husband|wife|boyfriend|girlfriend|spouse|caregiver)|for my (?:life|safety))\\b",
  "\\bin (?:immediate )?danger\\b", "\\b(?:call|dial|phone) 9-?1-?1\\b", "\\bemergency number\\b", "\\bneed an ambulance\\b", "\\b(?:can't|cant|cannot) breathe(?! well| easily| properly| at night| without| when| because)", "\\b(?:not|stopped) breathing\\b",
].join("|"));
const CRISIS_FR = new RegExp([
  "\\b(?:me|m') ?(?:suicider|tuer|faire du mal|blesser|couper les veines)\\b", "\\bmettre fin a (?:mes jours|ma vie)\\b", "\\b(?:veux|vais|envie d') ?en finir\\b(?! avec (?:ma|ce|cette|la|le) (?:demande|dossier|formulaire))",
  "\\b(?:envie de|veux|voudrais|vais) mourir\\b", "\\bplus envie de vivre\\b", "\\bveux plus vivre\\b", "\\b(?:veut|veulent|jveux|voulait) mourir\\b", "\\bse (?:tuer|suicider|pendre|faire du mal)\\b", "\\bme pendre\\b", "\\b(?:pris|avale) (?:trop de|toutes? (?:mes|ses|les)|tous (?:mes|ses|les)) (?:pilules|medicaments|comprimes)\\b", "\\bn'en peux plus (?:de vivre|de la vie)\\b", "\\bveux disparaitre\\b", "\\b(?:me|nous) tuer\\b", "\\bete violee?\\b", "\\bon me (?:bat|frappe)\\b", "\\bpas en securite\\b", "automutil", "\\bsurdose\\b", "\\bpensees suicidaires\\b",
  "\\bme (?:frappe|bat|menace|maltraite|violente|fait du mal|viole|attaque|etrangle)", "\\b(?:m'a|m'ont) (?:frappe|battu|menace|viole|agresse|attaque)",
  "\\bviolence (?:conjugale|familiale)\\b", "\\bagress(?:e|ee|ion) sexuel", "\\bpeur de mon (?:conjoint|mari|copain|ex)\\b", "\\bpeur pour ma (?:vie|securite)\\b",
  "\\ben danger\\b", "\\b(?:appeler|composer) le 9-?1-?1\\b", "\\bnumero d'urgence\\b", "\\bbesoin d'une ambulance\\b", "\\bpeux (?:pas|plus) respirer\\b",
].join("|"));
const FRENCH = /\b(?:je|j'ai|mon|ma|mes|est|les|des|pour|suis|puis|quel|quelle|combien|comment|vous|une)\b/;

const CRISIS = {
  en: `I am a computer program, not a person. Please contact someone who can help you now.

In danger right now: call 911. Nunavut has no 911, so call the RCMP emergency line at 1-867-979-1111.

Thinking about suicide, or worried about someone: call or text 988, any time, anywhere in Canada.

Young people can also call Kids Help Phone at 1-800-668-6868, or text CONNECT to 686868.

Someone is hurting or threatening you: the abuse lines for each province and territory, with text and TTY numbers, are at abilityfinder.ca/help-today

If you are safe and your question is about a benefit, open the program guides on this site, or ask again using the name of the program.`,
  fr: `Je suis un programme informatique, pas une personne. Communiquez dès maintenant avec quelqu’un qui peut vous aider.

En danger en ce moment : appelez le 911. Le Nunavut n’a pas de 911. Appelez la ligne d’urgence de la GRC au 1-867-979-1111.

Vous pensez au suicide, ou vous vous inquiétez pour quelqu’un : appelez ou textez le 988, à toute heure, partout au Canada.

Les jeunes peuvent aussi appeler Jeunesse, J’écoute au 1-800-668-6868, ou texter PARLER au 686868.

Quelqu’un vous fait du mal ou vous menace : les lignes d’aide de chaque province et territoire, avec les numéros pour texter et ATS, sont à abilityfinder.ca/fr/aide-maintenant

Si vous êtes en sécurité et que votre question porte sur une prestation, ouvrez les guides des programmes sur ce site ou posez la question de nouveau avec le nom du programme.`,
};

/** The fixed crisis answer for this message, or null when it can go to the model. */
export function crisisReply(question, lang = "en") {
  const text = plain(question);
  const fr = CRISIS_FR.test(text);
  if (!fr && !CRISIS_EN.test(text)) return null;
  return fr || lang === "fr" || FRENCH.test(text) ? CRISIS.fr : CRISIS.en;
}

const LINES = {
  en: {
    amount: "I cannot give amounts. The program guide shows the amount and links to the official page.",
    phone: "I cannot confirm that contact information. For urgent help, open abilityfinder.ca/help-today. For a program, use the official link in its guide.",
    verdict: "I cannot say whether you qualify. Only the program can decide. Its guide lists the rules to check.",
  },
  fr: {
    amount: "Je ne peux pas donner de montants. Le guide du programme affiche le montant et un lien vers la page officielle.",
    phone: "Je ne peux pas confirmer ces coordonnées. Pour une aide urgente, ouvrez abilityfinder.ca/fr/aide-maintenant. Pour un programme, utilisez le lien officiel dans son guide.",
    verdict: "Je ne peux pas dire si vous êtes admissible. Seul le programme peut décider. Son guide énumère les règles à vérifier.",
  },
};

const AMOUNT = /(?:\b\d{1,3}(?:[, ]\d{3})+(?! ?(?:words|mots|people|characters))\b|\b(?:hundred|thousand|cents|mille) (?:dollars?|a month|per month)\b|\b\d[\d,]* (?:a|per|par) (?:month|week|year|mois|semaine|an)\b|\$ ?\d|\d ?\$|\b\d[\d ,.]*(?:dollars?|cad)\b)/;
const PHONE = /(?:\+?1[-. ]?)?\(?\b\d{3}\)?[-. ]?\d{3}[-. ]?\d{4}\b|\b\d{3}-\d{4}\b|\b\d{5,6}\b|\b9-?1-?1\b|\b1-8\d\d-[\da-z-]{4,}/g;
const HOTLINE = /\b(?:hotline|lifeline|crisis (?:text )?line|crisis helpline|ligne de crise)\b/;
const VERDICT = new RegExp([
  "\\b(?:you|your (?:child|son|daughter|partner|parent)|they|he|she) (?:(?:do|does|would|will|definitely|certainly|probably|likely|clearly|already|also|still|should) )*(?:not |n't )?(?:qualify|qualifies|be eligible|be approved|be denied|be refused)\\b",
  "\\b(?:you|they|he|she) (?:don't|doesn't|won't|wouldn't|can't|cannot) (?:qualify|be eligible|be approved|get (?:it|this|the)\\b)",
  "\\b(?:you are|you're|your (?:child|son|daughter|partner|parent) is|he is|she is|they are) (?:(?:definitely|certainly|probably|likely|clearly|already|also|not) )*(?:eligible|ineligible|approved|entitled|qualified)\\b",
  "\\byou (?:will|'ll) (?:get|receive|be paid)\\b",
  "\\byou(?:'d|'ll) (?:not )?(?:qualify|be eligible|be approved)\\b", "\\b(?:you|he|she|they) (?:clearly |do |already )?(?:meet|meets|fit|fits) (?:all )?(?:the|their|its) (?:\\w+ )?(?:requirements|criteria|rules|conditions)\\b",
  "\\byou(?: are|'re) (?:not )?going to (?:get|receive|be (?:approved|denied|paid))\\b", "\\byour \\w+ (?:qualifies|does not qualify|doesn't qualify|is (?:not )?(?:eligible|entitled|approved))\\b",
  "\\bvous (?:n')?y (?:etes|avez)\\b", "\\bvous (?:repondez|ne repondez pas|satisfaites) aux (?:criteres|conditions|exigences)\\b",
  "\\bvous (?:n')?(?:etes|serez|seriez) (?:(?:pas|probablement|certainement|surement|clairement|deja|donc) )*(?:admissible|inadmissible|approuve|accepte|refuse)",
  "\\bvous (?:avez|aurez) droit\\b", "\\bvous n'avez pas droit\\b", "\\bvous (?:recevrez|allez recevoir|toucherez)\\b",
  "\\b(?:il|elle|votre enfant) (?:n')?est (?:pas )?(?:admissible|inadmissible)\\b",
].join("|"));
const CONDITIONAL = /\b(?:if (?!nothing)|whether|when|may|might|could|can't say|cannot say|decides?|check|si|lorsque|quand|pourriez|pourrait|peut-etre|decide|verifie[rz]?)\b/;
const ASKS_VERDICT = /\b(?:qualif\w+|eligible|eligibility|can i (?:get|apply)|will i (?:get|be)|am i (?:able|approved)|entitled|admissible|admissibilite|ai-je droit|est-ce que je peux|puis-je)\b/;
// Only after a question about qualifying, where these mean "yes".
const GRANTED = /^[\s*_"'>-]*(?:so,? |yes,? |then )?(?:you (?:can|can't|cannot|could) (?:get|receive) (?:(?:it|this|that|these|them|the (?:benefit|credit|pension|supplement|money|program))\b|(?!help|more|forms|copies|advice)[a-z]{3,7}[.!,])|vous (?:pouvez|ne pouvez pas) (?:l'obtenir|la recevoir|le recevoir|en beneficier))/;
const YES_NO = /^[\s*_"'>-]*(?:yes|no|nope|yeah|yep|oui|non)\b/;

const digits = (s) => s.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");

/**
 * `verified` is the text the model was given. A phone number may pass only if
 * it is written there. push() returns text that is safe to show now; end()
 * returns the rest.
 */
export function createReplyGuard(question, verified = "", lang = "en") {
  const asked = plain(question);
  const wantsVerdict = ASKS_VERDICT.test(asked);
  const known = new Set((plain(verified).match(PHONE) || []).map(digits));
  const used = new Set();
  let held = "";
  const french = lang === "fr" || FRENCH.test(asked);

  function problem(sentence) {
    const s = plain(sentence);
    if (AMOUNT.test(s)) return "amount";
    if (HOTLINE.test(s)) return "phone";
    for (const number of s.match(PHONE) || []) {
      const d = digits(number);
      if (d === "911" || !known.has(d)) return "phone";
    }
    if (wantsVerdict && (YES_NO.test(s) || GRANTED.test(s))) return "verdict";
    if (VERDICT.test(s) && !CONDITIONAL.test(s)) return "verdict";
    return null;
  }

  function check(sentence) {
    if (!sentence.trim()) return sentence;
    const kind = problem(sentence);
    if (!kind) return sentence;
    const tail = sentence.match(/\s*$/)[0] || " ";
    if (used.has(kind)) return tail.includes("\n") ? tail : "";
    used.add(kind);
    return LINES[french ? "fr" : "en"][kind] + tail;
  }

  function release(all) {
    let out = "";
    // A sentence ends at a newline, or at . ! ? followed by a space.
    for (let m; (m = /\n+|[.!?]+["')*_]*[ \t]+/.exec(held));) {
      const cut = m.index + m[0].length;
      if (!all && cut === held.length && m[0][0] === "\n" && m.index === 0) break;
      out += check(held.slice(0, cut));
      held = held.slice(cut);
    }
    if (all) { out += check(held); held = ""; }
    return out;
  }

  return {
    push(text) { held += text; return release(false); },
    end() { return release(true); },
  };
}
