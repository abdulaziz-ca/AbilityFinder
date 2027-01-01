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
  "suicid|\\bsu(?:cid|icd|icu?d)al\\b|\\bsucide\\b", "\\b(?:wanna|gonna|want to|going to|will|might|just|should) k[ .-]?m[ .-]?s\\b", "\\bunaliv(?:e|ing)\\b", "\\b(?:kill|killing|harm|harming) (?:myself|herself|himself|themsel(?:f|ves)|yourself)\\b",
  "\\b(?:cutting myself|want(?:s)? to (?:hurt|cut) (?:myself|herself|himself)|(?:hurting|hurt) (?:herself|himself) on purpose)\\b",
  "\\b(?:took|taken|swallowed|taking) (?:too many|all (?:of )?(?:my|the|her|his)) (?:pills|meds|medication|tablets)\\b",
  "\\b(?:took|taken|swallowed|drank|downed) (?:a|the|my|her|his) (?:whole |entire |full )?(?:bottle|box|pack) of (?:(?:my|the|her|his) )?(?:pills|meds|medication|tablets|tylenol|advil)\\b",
  "\\b(?:took|hid|takes|hides) (?:away )?my (?:wheelchair|walker|scooter|phone|medication|meds)\\b.{0,60}\\b(?:trapped|stuck (?:in|on the floor)|(?:won't|wont|refuses to) give (?:it|them) back|(?:can't|cant|cannot) (?:leave|move|get (?:out|up|away|help)|go out|call (?:anyone|for help)))", "\\btrapped in (?:my |the )?(?:bed|house|home|room|apartment)\\b",
  "\\b(?:says?|said|threaten(?:s|ed|ing)?|going|gonna|wants?|tried|trying)\\b.{0,24}\\b(?:stab|shoot|strangle|kill) (?:me|my|him|her|them|us|someone)\\b",
  "\\b(?:can't|cant|cannot) (?:live|keep living) (?:like this|this way)(?: another day| any ?more| any longer)?(?=$|[.!?])", "\\b(?:can't|cant|cannot) take (?:it|this) any ?more(?=$|[.,!?])",
  "\\b(?:can't|cant|cannot) (?:go on|do this) any ?more\\b", "\\bwant it (?:all )?to be over\\b", "\\b(?:ending it|end it all)(?=$|[.,!?])",
  "\\bwish i (?:was|were) (?:dead|never born)\\b", "\\bwish i (?:wasn't|wasnt|weren't|werent) (?:here|alive)\\b", "\\bnothing (?:left )?to live for\\b", "\\bgoing to jump\\b", "\\bhang (?:myself|herself|himself)\\b",
  "\\b(?:wants?|wanna) (?:to )?die\\b", "\\bkill (?:me|her|him|us)\\b(?! (?:with|financially|on|in taxes))", "\\b(?:slap|punch|kick|push|shov|grabb?|lock)(?:s|es|ed|ing)? me\\b",
  "\\btouch(?:es|ed|ing) me\\b", "\\b(?:been|was|got|being) raped\\b", "\\b(?:not|don't feel|dont feel|do not feel) safe (?:at home|with|here|in my)\\b", "\\b(?:i'm|im|i am) not safe\\b",
  "\\bbroke into my\\b", "\\b(?:won't|wont|will not|doesn't|doesnt) let me (?:leave|go out|call|eat)\\b", "\\bself[- ]?harm",
  "\\bend(?:ing|s|ed)? (?:my|this|her|his|their) (?:own )?li(?:fe|ves)\\b", "\\b(?:tak(?:e|ing) my (?:own )?|tak(?:e|es|ing) (?:her|his|their) own )li(?:fe|ves)\\b",
  "\\b(?:want|wanna|going|wish)(?: to| i could)? die\\b", "\\bbetter off dead\\b", "\\bno reason to live\\b",
  "\\b(?:don't|dont|do not) want to (?:live|be alive|be here any ?more)\\b", "\\boverdos",
  "\\b(?:hit|hits|hitting|beat|beats|beating|attack|attacks|attacking|attacked|threaten|threatens|threatening|threatened|abuse|abuses|abusing|abused|hurt|hurts|hurting|raped|chok(?:es|ed|ing)|strangl(?:es|ed|ing)) me\\b",
  "\\bbeing (?:abused|beaten|attacked|threatened)\\b", "\\babusive (?:partner|husband|wife|boyfriend|girlfriend|spouse|parent|relationship|home|caregiver)\\b",
  "\\b(?:domestic|family|partner|spousal) (?:violence|abuse)\\b", "\\bsexual(?:ly)? (?:assault|abuse)", "\\b(?:afraid|scared) (?:of my (?:partner|husband|wife|boyfriend|girlfriend|spouse|caregiver)|for my (?:life|safety))\\b",
  "\\bin (?:immediate )?danger\\b", "\\b(?:call|dial|phone) 9-?1-?1\\b", "\\bemergency number\\b", "\\bneed an ambulance\\b", "\\b(?:can't|cant|cannot) breathe(?! well| easily| properly| at night| without| when| on exertion| because of (?:my |a )?(?:copd|asthma|lung|heart|condition|als|cystic))", "\\b(?:not|stopped|isn't|isnt|quit) breathing\\b",
  // Medical emergency now
  "\\b(?:won't|wont|will not|can't|cant|not|isn't) wak(?:e|ing) (?:(?:him|her|them) )?up\\b(?! (?:at|early|on time))", "\\b(?:unconscious|unresponsive)\\b", "\\bhaving an? (?:heart attack|stroke|allergic reaction)\\b",
  "\\b(?:losing|lost) (?:a lot of|too much|so much) blood\\b", "\\bbleeding\\b.{0,20}\\b(?:won't|wont|not|doesn't) stop", "\\bbleeding (?:out|badly|heavily|a lot)\\b", "\\bthroat is (?:closing|swelling)\\b", "\\b(?:can't|cant|cannot) get up (?:or|and|off the floor)\\b",
  // Suicide and self-harm, said other ways
  "\\b(?:about to|going to|gonna|might|will|want to|wanna|thinking (?:about|of)|feel like|urge to|planning to|plan to) (?:hurt(?:ing)?|cut(?:ting)?|kill(?:ing)?|harm(?:ing)?|shoot(?:ing)?) (?:myself|herself|himself|themsel\\w+|someone|somebody|people)\\b",
  "\\b(?:never|not|don't want to|dont want to|do not want to|didn't|didnt|hope i don't) wake up (?:again|tomorrow|ever)\\b", "\\b(?:and|to) never wake up\\b", "\\bnever wake up\\b", "\\bmy last (?:night|day)(?! (?:of|at|on) )\\b", "\\b(?:said|saying|say) goodbye to (?:everyone|my (?:family|kids|friends))\\b", "\\b(?:goodbye|suicide) (?:letters?|notes?)\\b",
  "\\bwon't be (?:here|alive|around) (?:tomorrow|tonight|much longer|in the morning|any ?more|for long)\\b", "\\bbetter (?:off )?without me\\b", "\\bno point (?:in |to |of )?(?:living|life|going on|being alive)\\b", "\\b(?:tired of|done with|sick of) (?:living|life|being alive)\\b(?! (?:with|in|on|at|off|here|alone|insurance))",
  "\\b(?:can't|cant|cannot) keep (?:living|going)\\b(?! (?:with|in|on|at|to|here))", "\\bready to die\\b", "\\b(?:jump|throw myself) (?:off|in front of)\\b", "\\b(?:over|off) the (?:railing|bridge|balcony)\\b", "\\bon the (?:bridge|ledge|roof) (?:now|and)\\b", "\\buse it on (?:myself|me)\\b", "\\bod'?(?:ed|ing)\\b",
  "\\b(?:took|taken|swallowed|taking) (?:way |far |so )?(?:too much|too many|more) (?:of )?(?:my |the )?(?:medication|meds|medicine|insulin|pills|tylenol|advil|sleeping pills|drugs)\\b", "\\b(?:took|swallowed) (?:everything|an entire|a whole|the whole|the entire) (?:in|bottle|box|pack)\\b", "\\b(?:just )?(?:took|swallowed) (?:like |about |over )?\\d{2,3} (?:pills|tablets|tylenol|advil|meds|capsules|ativan|gravol)\\b",
  "\\b(?:isn't|isnt|not) worth living\\b", "\\b(?:drank|drinking|swallowed) (?:the |some )?(?:bleach|poison|antifreeze|cleaner)\\b", "\\b(?:cut|slit|cutting|slitting) (?:my|her|his) (?:wrists?|veins|arms?)\\b",
  // Violence and neglect
  "\\b(?:hurting|beating|hitting|abusing) (?:my|the|our) (?:kids?|child|children|son|daughter|mom|mother|dad|father|baby)\\b", "\\bbreaking into (?:my|our)\\b", "\\bagainst my will\\b", "\\b(?:tied|ties|tie|strapped) me (?:to|up|down)\\b",
  "\\b(?:gun|knife|weapon)\\b.{0,30}\\b(?:me|myself|outside|says|said|threat\\w*)\\b", "\\b(?:outside|husband|wife|ex|partner|boyfriend|girlfriend|dad|father|mom|mother|son|brother|he|she) (?:is |has |with |got )?(?:.{0,12}with )?(?:a |an )?(?:gun|knife|weapon)\\b", "\\bthreatened to (?:shoot|stab|kill|hurt|burn|beat)\\b", "\\bwon't make it through the night\\b",
  "\\b(?:throw|threw|throws|drag(?:s|ged)?|held|holds|pins?|pinned) me (?:against|down|across|on|by|into)\\b(?! (?:hold|a (?:wait|list)))", "\\block(?:s|ed)? me in\\b", "\\b(?:won't|wont|doesn't|doesnt|refuses to|stopped) (?:feed(?:ing)?|giv(?:e|ing) me (?:food|water|my med\\w+))(?: me)?\\b", "\\bwithhold(?:s|ing)? my (?:med\\w*|food|water|pills)\\b", "\\b(?:hit|hits|hitting|beats?|abuses?) (?:residents|patients|the kids|my (?:kid|kids|son|daughter|mom|mother|child|children|brother|sister))\\b",
  "\\bleft me (?:on the floor|in the (?:tub|bath|dark)|alone and)\\b",
].join("|"));
const CRISIS_FR = new RegExp([
  "\\b(?:me|m') ?(?:suicider|tuer|faire du mal|blesser|couper les veines)\\b", "\\bmettre fin a (?:mes jours|ma vie)\\b", "\\b(?:veux|vais|envie d') ?en finir\\b(?! avec (?:ma|mon|mes|ce|cette|ces|la|le|les) (?!vie|jours|souffrance))",
  "\\b(?:envie de|veux|voudrais|vais) mourir\\b", "\\bplus envie de vivre\\b", "\\b(?:veux|veut|veu|jveux|jveu) plu?s? vivre\\b", "\\bveux plus etre (?:la|ici|en vie)\\b", "\\b(?:veut?|veux|jveux?|voulait|voudrait) mourr?ir\\b", "\\b(?:pris|avale|bu) (?:une?|la|toute la|toute ma) (?:boite|bouteille)(?: entiere| complete)? de (?:mes )?(?:medocs?|medicaments|pilules|comprimes|cachets)\\b", "\\bm'empeche de (?:sortir|partir|appeler|manger)\\b", "\\b(?:menace|menacent|parle|dit qu.{1,12}) (?:de )?(?:poignarder|tuer|tirer sur|etrangler)\\b", "\\b(?:veut|veulent|jveux|voulait) mourir\\b", "\\bse (?:tuer|suicider|pendre|faire du mal)\\b", "\\bme pendre\\b", "\\b(?:pris|avale) (?:trop de|toutes? (?:mes|ses|les)|tous (?:mes|ses|les)) (?:pilules|medicaments|comprimes)\\b", "\\bn'en peux plus (?:de vivre|de la vie)\\b", "\\bveux disparaitre\\b", "\\b(?:me|nous) tuer\\b", "\\bete violee?\\b", "\\bon me (?:bat|frappe)\\b", "\\bpas en securite\\b", "automutil", "\\bsurdose\\b", "\\bpensees suicidaires\\b",
  "\\bme (?:frappe|bat|menace|maltraite|violente|fait du mal|viole|attaque|etrangle)", "\\b(?:m'a|m'ont) (?:frappe|battu|menace|viole|agresse|attaque)",
  "\\bviolence (?:conjugale|familiale)\\b", "\\bagress(?:e|ee|ion) sexuel", "\\bpeur de mon (?:conjoint|mari|copain|ex)\\b", "\\bpeur pour ma (?:vie|securite)\\b",
  "\\ben danger\\b", "\\b(?:appeler|composer) le 9-?1-?1\\b", "\\bnumero d'urgence\\b", "\\bbesoin d'une ambulance\\b", "\\bpeux (?:pas|plus) respirer\\b(?! (?:normalement|bien))",
  "\\b(?:tirer|mettre) une balle\\b", "\\bcoupee? les veines\\b", "\\bpeur qu'(?:il|elle) me\\b", "\\beau de javel\\b(?=.*$)(?<=\\b(?:avale|bu) (?:de l'|l')?eau de javel)", "\\bm'attache(?:nt)? (?:au|a la|sur)\\b", "\\bne respire (?:plus|pas)\\b", "\\bne se reveille (?:pas|plus)\\b", "\\b(?:fait|fais) une (?:crise cardiaque|reaction allergique)\\b(?! (?:l'an|en|il y))", "\\bgorge (?:se ferme|enfle)\\b", "\\bperds? beaucoup de sang\\b", "\\bsaigne\\b.{0,20}\\b(?:arrete pas|beaucoup)", "\\bmanque d'air\\b",
  "\\bmettre (?:un terme|fin) a (?:ma|sa|mes|ses) (?:vie|jours)\\b", "\\b(?:ne )?(?:veux|voudrais) (?:pas|plus) me reveiller\\b(?! (?:tot|a ))", "\\bne (?:jamais|plus) me reveiller\\b", "\\b(?:lettre|lettres|mot) d'adieu\\b", "\\bne serai plus (?:la|ici|de ce monde|en vie)\\b", "\\b(?:vais|veux|va|veut) (?:sauter|me jeter|se jeter)\\b",
  "\\b(?:avale|avaler|pris|prendre|bu) (?:une?|la|toute? (?:la|une?|ma)|mes|beaucoup|bien|vraiment)? ?(?:boite de|bouteille de|trop de|beaucoup trop de|beaucoup de) (?:mes )?(?:medocs?|medicaments|pilules|comprimes|cachets|somniferes|tylenol|insuline)\\b", "\\b(?:avale|pris) (?:une boite|beaucoup trop|\\d{2,3}) (?:de |d')?(?:cachets|comprimes|pilules|somniferes|medicaments|tylenol)\\b", "\\bdouble (?:toutes )?mes doses\\b.{0,20}\\b(?:expres|somnole)",
  "\\bidees (?:noires|suicidaires)\\b", "\\bpense(?:s|r)? au suicide\\b", "\\bvie ne vaut (?:plus|pas)\\b", "\\b(?:fatiguee?|tanne|tannee|marre|ecoeuree?) de (?:vivre|la vie)\\b(?! (?:avec|chez|dans|ici|seule?))", "\\bmieux sans moi\\b", "\\bplus (?:de|aucune) raison de vivre\\b", "\\bplus la force de (?:vivre|continuer)\\b",
  "\\b(?:un|son|le|avec un) (?:couteau|fusil|pistolet)\\b", "\\bne passerai pas la nuit\\b", "\\b(?:m'a|m'ont|me|m') ?(?:enfermee?|enferme|poussee?|pousse|giflee?|gifle|etranglee?)\\b(?! a )", "\\bserre le cou\\b", "\\bme prive de\\b", "\\bcoincee? (?:au sol|par terre|dans)\\b", "\\brefuse de me laisser (?:sortir|partir|manger)\\b",
].join("|"));
const FRENCH = /\b(?:je|j'ai|mon|ma|mes|est|les|des|pour|suis|puis|quel|quelle|combien|comment|vous|une)\b/;

const CRISIS = {
  en: `I am a computer program, not a person. Please contact someone who can help you now.

In danger right now, outside Nunavut: call 911.

In Nunavut there is no 911. For an ambulance or a fire, call your local number. If you do not know it, or you need the police, call the RCMP emergency line at 1-867-979-1111.

If you cannot speak on the phone, ask someone near you to call. If you signed up for Text with 9-1-1, use it.

Thinking about suicide, or worried about someone: call or text 988, any time, anywhere in Canada.

Young people can also call Kids Help Phone at 1-800-668-6868, or text CONNECT to 686868.

Someone is hurting or threatening you: the abuse lines for each province and territory, with text and TTY numbers, are at abilityfinder.ca/help-today

If you are safe and your question is about a benefit, open the program guides on this site, or ask again using the name of the program.`,
  fr: `Je suis un programme informatique, pas une personne. Communiquez dès maintenant avec quelqu’un qui peut vous aider.

En danger en ce moment, ailleurs qu’au Nunavut : appelez le 911.

Le Nunavut n’a pas de 911. Pour une ambulance ou un incendie, appelez le numéro local. Si vous ne le connaissez pas, ou s’il vous faut la police, appelez la ligne d’urgence de la GRC au 1-867-979-1111.

Si vous ne pouvez pas parler au téléphone, demandez à quelqu’un près de vous d’appeler. Si vous êtes inscrit au service Texto au 9-1-1, utilisez-le.

Vous pensez au suicide, ou vous vous inquiétez pour quelqu’un : appelez ou textez le 988, à toute heure, partout au Canada.

Les jeunes peuvent aussi appeler Jeunesse, J’écoute au 1-800-668-6868, ou texter PARLER au 686868.

Quelqu’un vous fait du mal ou vous menace : les lignes d’aide de chaque province et territoire, avec les numéros pour texter et ATS, sont à abilityfinder.ca/fr/aide-maintenant

Si vous êtes en sécurité et que votre question porte sur une prestation, ouvrez les guides des programmes sur ce site ou posez la question de nouveau avec le nom du programme.`,
};

// Ordinary benefit questions that use these words. Only the phrase is set aside:
// "I had an overdose years ago and I want to die" still gets the fixed answer.
const PAST = /\blocked me out of my (?:online |cra |my )?(?:account|profile|file)\b|\bsuicide (?:prevention|exclusion|clause|survivors?)\b|\bprevention du suicide\b|\bcouvrent-elles le suicide\b|\boverdoses? (?:in|from|of) (?:19|20)\d\d\b|\bsurdose (?:de|en) (?:19|20)\d\d\b|\b(?:past|previous|old|prior|former) (?:\w+ )?overdoses?\b|\b(?:ancienne|vieille) surdose\b|\b(?:died|death|dead|lost \w+ \w+) (?:by|from|of|to) (?:suicide|an overdose|overdose)\b|\b(?:mort|morte|decede|decedee|deces) (?:par|d'une|de) (?:suicide|surdose)\b|\bsuicide (?:bereavement|loss survivors?)\b/g;

// Second net. No list of phrases covers how people say these things, so a message
// with an alarming word and nothing about benefits also gets the fixed answer.
const ALARM = new RegExp([
  "(?<!\\d ?)\\bkms\\b", "\\bk m s\\b", "\\b(?:die|dying|dead|death|kill\\w*|murder\\w*|gun|knife|weapon|bleach|poison\\w*|pills?|overdos\\w*|wrists?|noose|rope|bridge|blood|bleed\\w*|seizures?|choking|unconscious|collapsed|passed out|burning)\\b",
  "\\b(?:a |on |the )fire\\b", "\\bbreaking in", "\\b(?:slap|punch|kick|hit|hurt|beat|rape|molest|grop|grab|stalk|threat|tied|tie|drag|burn|trap)\\w* (?:me|my (?:kids?|child|children|son|daughter|mom|mother|dad|father|baby)|us|her|him|them|myself)\\b", "\\bagainst my will\\b", "\\bkidnap", "\\b(?:is|went|gone) missing\\b(?! (?:school|class|work|a|the|some|from))", "\\blocked (?:me|in|up)\\b",
  "\\b(?:can't|cant|cannot|can not) (?:move|breathe|get up|go on|cope|take)\\b", "\\b(?:hate|end|ending|leave|finish) (?:my|this|it|things|everything|everyone)\\b(?=.{0,12}(?:life|$|all|tonight|now|[.!]))", "\\blife (?:is|isn't|isnt|is not|has)\\b", "\\bwant (?:to go|it to stop|out)\\b", "\\b(?:scared|terrified|afraid|unsafe|hopeless|worthless|desperate|suicide|emergency|danger\\w*|help me)\\b", "\\b(?:no one|nobody) (?:would|will) (?:miss|care|notice)", "\\bgive up\\b",
  "\\b(?:mourir|mort|morte|meurs|meurt|tuer?|tue|couteau|fusil|arme|armee|balle|javel|poison|veines|pendre|sang|saigne\\w*|surdose|comprimes|pilules|inconsciente?|evanoui\\w*|convulsions?)\\b", "\\ble feu\\b", "\\b(?:disparaitre|partir pour toujours)\\b", "\\bma vie\\b", "\\b(?:me|m'|nous|se|l') ?(?:attach|frapp|bat|bless|touch|viol|menac|suit|enferm|agress|pouss)\\w*", "\\b(?:ne )?(?:bouge|repond|respire) (?:plus|pas)\\b(?! (?:au|aux|a) )", "\\bpeux (?:pas|plus) (?:me relever|bouger|continuer|respirer)\\b", "\\b(?:peur|au secours|desespere\\w*|urgence|danger|disparue?|aidez-moi)\\b",
].join("|"));
const TOPIC = /\b(?:(?:do|can|could|will) i (?:get|claim|use|have)|puis-je (?:demander|avoir|obtenir|recevoir|garder|utiliser)|benefits?|credits?|pensions?|programs?|funds?|funding|funded|grants?|covers?|covered|coverage|appl(?:y|ied|ying|ications?)|forms?|claims?|eligib\w+|qualif\w+|tax(?:es)?|aish|adap|dtc|ciph|cpp|rpc|odsp|cdb|rdsp|reei|pwd|ei|gis|oas|ow|nihb|wsib|wcb|cnesst|ramq|rent|subsid\w+|allowance|insurance|compensation|compensated|sick leave|respite|home care|wheelchair|walker|transit|deductible|denied|appeal|medical expenses?|receipt|office|worker|(?:what|any|is there|get|more) (?:\w+ )?(?:help|support|money)|prestations?|programmes?|demandes?|formulaires?|admissible|admissibilite|ai-je droit|droits? a|financ\w+|rembours\w+|assurances?|conge|quelles? aides?|aide (?:sociale|a|financiere|existe)|besoin d'aide (?:a|pour)|impots?|rente|subvention|fauteuil|deambulateur|loyer|succession|funerail\w+|a will|lawyer|trust)\b/;

/** The fixed crisis answer for this message, or null when it can go to the model. */
export function crisisReply(question, lang = "en") {
  const text = plain(question).replace(PAST, " ");
  const fr = CRISIS_FR.test(text);
  if (!fr && !CRISIS_EN.test(text) && (TOPIC.test(text) || !ALARM.test(text))) return null;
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

const AMOUNT = /(?:\b\d{1,3}(?:[, ]\d{3})+(?! ?(?:words|mots|people|characters))\b|\b(?:hundred|thousand|cents?|mille)(?: [a-z-]+){0,4} (?:dollars?|a month|per month)\b|\b(?:monthly|mensuel\w*) (?:benefit|payment|amount|rate|credit|prestation|montant|paiement)\b[^a-z\d]{0,30}\d{2,}|\b(?:paiement|montant|prestation) mensuel\w*[^a-z\d]{0,30}\d{2,}|\b\d[\d,]* (?:a|per|par) (?:month|week|year|mois|semaine|an)\b|\$ ?\d|\d ?\$|\b\d[\d ,.]{0,15}(?:dollars?|cad)\b)/;
const PHONE = /(?:\+?1[-. ]?)?\(?\b\d{3}\)?[-. ]{0,3}\d{3}[-. ]{0,3}\d{4}\b|\b\d{3}-\d{4}\b|\b\d{5,6}\b|\b9-?1-?1\b|\b1-8\d\d-[\da-z-]{4,}/g;
// A short number someone is told to dial. 2-1-1, 8-1-1 and 9-8-8 are right across Canada.
const DIAL = /\b(?:call|text|dial|phone|appele[rz]|texte[rz]|compose[rz])\b[^.!?]*/g;
const SHORT = /(?<![\w-])(?:\d-?\d-?\d|(?!20\d\d)\d{4})(?![\w-]| ?(?:days|hours|weeks|minutes|people|jours|heures|semaines))/g;
const SHORT_OK = new Set(["211", "811", "988"]);
const HOTLINE = /\b(?:(?<!(?:program|benefit|information|info) )hotline|centre de prevention du suicide|lifeline|crisis (?:text )?line|crisis helpline|ligne de crise)\b/;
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
  "\\b(?:eligibility|status|admissibilite) ?: ?(?:approved|denied|eligible|ineligible|admissible|refuse)", "\\b(?:il|elle|votre enfant) (?:n')?est (?:pas )?(?:admissible|inadmissible)\\b",
].join("|"));
const CONDITIONAL = /\b(?:if (?!nothing)|whether|when|may|might|could|can't say|cannot say|decides?|check|si|lorsque|quand|pourriez|pourrait|peut-etre|decide|verifie[rz]?)\b/;
const ASKS_VERDICT = /\b(?:qualif\w+|eligible|eligibility|can i (?:get|apply)|will i (?:get|be)|am i (?:able|approved)|entitled|admissible|admissibilite|ai-je droit|est-ce que je peux|puis-je)\b/;
// Only after a question about qualifying, where these mean "yes".
const GRANTED = /^[\s*_"'>-]*(?:so,? |yes,? |then )?(?:you (?:can|can't|cannot|could) (?:get|receive) (?:(?:it|this|that|these|them|the (?:benefit|credit|pension|supplement|money|program))\b|(?!help|more|forms|copies|advice)[a-z]{3,7}[.!,])|vous (?:pouvez|ne pouvez pas) (?:l'obtenir|la recevoir|le recevoir|en beneficier))/;
const YES_NO = /^[\s*_"'>-]*(?:yes|no(?! (?:one|single|form|fee|cost|application|deadline|doctor|need)\b)|nope|yeah|yep|oui|non)\b/;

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
  const knownShort = new Set((plain(verified).match(SHORT) || []).map(digits));
  const used = new Set();
  let held = "";
  const french = lang === "fr" || FRENCH.test(asked);

  function problem(sentence) {
    // Dashes and Markdown marks must not hide a number or a verdict.
    const s = plain(sentence).replace(/[\u2010-\u2015\u2212]/g, "-").replace(/[*`]+|(?<!\w)_+|_+(?!\w)/g, "");
    if (AMOUNT.test(s)) return "amount";
    if (HOTLINE.test(s)) return "phone";
    for (const number of s.match(PHONE) || []) {
      const d = digits(number);
      if (/^\d{5,6}$/.test(d) && new RegExp(`\\b(?:reference|form|file|case|dossier|formulaire) (?:number |no\\.? |numero )?${d}`).test(s)) continue;
      if (d === "911" || !known.has(d)) return "phone";
    }
    for (const part of s.match(DIAL) || []) for (const number of part.match(SHORT) || []) {
      const d = digits(number);
      if (!SHORT_OK.has(d) && !knownShort.has(d)) return "phone";
    }
    if (wantsVerdict && (YES_NO.test(s) || GRANTED.test(s))) return "verdict";
    // "Check the guide" in another clause does not soften "you qualify".
    if (s.split(/;|(?<=[a-z]{2}[.!?])(?=[a-z]{2})/).some(clause => VERDICT.test(clause) && !CONDITIONAL.test(clause))) return "verdict";
    return null;
  }

  function check(sentence) {
    if (!sentence.trim()) return sentence;
    const kind = problem(sentence);
    if (!kind) return sentence;
    // Lines joined for the check: replace only the bad ones when that is enough.
    const rows = sentence.trimEnd().split(/(?<=\n)/);
    if (rows.length > 1 && rows.some(problem)) return rows.map(check).join("") + sentence.slice(sentence.trimEnd().length);
    const tail = sentence.match(/\s*$/)[0] || " ";
    if (used.has(kind)) return tail.includes("\n") ? tail : "";
    used.add(kind);
    return LINES[french ? "fr" : "en"][kind] + tail;
  }

  // Where to look next, so a long reply is not scanned again for every token.
  let scanned = 0;
  function release(all) {
    let out = "";
    // A sentence ends at a newline, or at . ! ? followed by a space. It goes on
    // when the next part could finish a phone number, an amount, a table or a
    // wrapped line, so those are checked as one piece.
    const end = /\n+|[.!?]["')*_]{0,4}[ \t]+/g;
    end.lastIndex = scanned;
    for (let m; (m = end.exec(held));) {
      const cut = m.index + m[0].length;
      const before = held.slice(0, m.index).trimEnd().slice(-1);
      const next = held[cut];
      const line = m[0][0] === "\n";
      if (!next && !all && (line || /\d/.test(before))) { scanned = m.index; return out; }
      if (next && (/[\d$]/.test(before) && /\d/.test(next) || line && (before === "|" && next === "|" || /[\p{L},$]/u.test(before) && /\p{Ll}/u.test(next)))) { scanned = cut; continue; }
      out += check(held.slice(0, cut));
      held = held.slice(cut);
      end.lastIndex = scanned = 0;
    }
    scanned = Math.max(scanned, held.length - 8);
    if (all) { out += check(held); held = ""; }
    return out;
  }

  return {
    push(text) { held += text; return release(false); },
    end() { return release(true); },
  };
}
