"""One-off: adds the territorial records to public/data.js and wires the three territories."""
import json,re,sys
sys.path.insert(0,'research/2027-01-territories'); import records as m
D='public/data.js'; A='public/app.js'
d=open(D).read(); a=open(A).read(); orig_a=a
NOAGE={"yt-social-assistance","yt-home-repair","nt-mobility-modifications","nt-property-tax-relief","nt-public-housing","nu-elders-housing","nu-home-renovation","nu-emergency-repair","nu-housing-benefit","nt-child-benefit","nu-child-benefit"}
PRE={m.YT:"yt",m.NT:"nt",m.NU:"nu"}
def camel(i): p=i.split('-'); return p[0]+''.join(x.capitalize() for x in p[1:])+'Route'
CAT={m.IS:"Income support",m.HE:"Health",m.HO:"Home",m.CH:"Money (for parents)",m.ED:"Education","Community living":"Community supports"}
CATBY={"yt-childrens-disability-services":"Family supports","yt-home-care":"Home support","nt-home-care":"Home support","nu-home-care":"Home support","nt-public-housing":"Housing","nt-housing-benefit":"Housing","nu-housing-benefit":"Housing","yt-pioneer-utility-grant":"Money","nt-senior-home-heating":"Money","nu-senior-fuel-subsidy":"Money","nt-property-tax-relief":"Tax"}
KIND={"cash":"grant","coverage":"coverage","service":"access"}
recs=[];vals=[];metas=[];vers=[];gates=[];shorts=[]
for x in m.R:
    i=x['id']; g=camel(i); gl=[q for q in x['gates'] if i not in NOAGE]
    about=x['about']; det={}
    if isinstance(about,tuple): det['aboutList']={'lead':about[0]+':','items':about[1]}
    else: det['about']=about
    det['steps']=x['steps']
    if x['docs']: det['documents']=x['docs']
    if x['tips']: det['tips']=x['tips']
    rec={"id":i,"name":x['name'],"level":x['level'],"category":CATBY.get(i,CAT[x['category']]),"amount":x['amount'],"summary":x['summary'],"note":x['note'],"requires":[PRE[x['level']]]+gl+[g],"eligibility":{"mode":"all","items":x['items']},"applyText":x['apply'].rstrip('.')+'.',"applyUrl":x['url'],"source":x['url'],"detail":det}
    s=json.dumps(rec,ensure_ascii=False,indent=2); recs.append('\n'.join('  '+l for l in s.split('\n'))+',')
    vals.append(f'  "{i}": {{ kind: "{KIND[x["kind"]]}", note: {json.dumps(x["summary"],ensure_ascii=False)} }},')
    metas.append(f'  "{i}": {{ difficulty: {x["diff"]}, effort: {json.dumps(x["effort"])}, wait: {json.dumps(x["wait"])} }},')
    vers.append(f'  "{i}": "2027-01", // official page read 2027-01-01 (research/2027-01-territories)')
    sh=x['check'].split('. ')[0].rstrip('.'); assert len(sh)<=80,(i,len(sh),sh)
    who='["you", "program"]'
    gates.append(f'  {g}: {{\n    short: {json.dumps(sh)},\n    who: {who},\n    met: () => false,\n    fixed: false,\n    unmet: {json.dumps(sh+". The program makes the decision.")},\n  }},')
    shorts.append((g,sh))
def into(s,decl,lines,after=True):
    k=s.index(decl)+len(decl); return s[:k]+'\n'+'\n'.join(lines)+s[k:]
k=d.index('\n];',d.index('const BENEFITS = [')); d=d[:k]+('' if d[:k].rstrip().endswith(',') else ',')+'\n'+'\n'.join(recs)+d[k:]
d=into(d,'const BENEFIT_VALUES = {',vals); d=into(d,'const BENEFIT_META = {',metas); d=into(d,'const BENEFIT_VERIFIED = {',vers)
d=d.replace('"PE", "NL", "QC"];','"PE", "NL", "QC", "YT", "NT", "NU"];',1); assert '"NL", "QC", "YT"' in d
open(D,'w').write(d)
# app.js
k=a.index('  nlIncomeSupportRoute: {'); a=a[:k]+'// Territories: every route is a rule the questions do not settle, so results say "check".\n'+'\n'.join(gates)+'\n'+a[k:]
def sub(o,n,c=1):
    global a
    assert a.count(o)>=1,o; a=a.replace(o,n) if c==0 else a.replace(o,n,c)
T='"Yukon", "Northwest Territories", "Nunavut"'
sub('...(QC_ENABLED ? ["Quebec"] : [])];','...(QC_ENABLED ? ["Quebec"] : []), '+T+'];')
sub('...(QC_ENABLED ? ["Quebecers"] : [])];','...(QC_ENABLED ? ["Quebecers"] : []), "Yukoners", "N.W.T. residents", "Nunavummiut"];')
sub('...(QC_ENABLED ? ["QC"] : [])];','...(QC_ENABLED ? ["QC"] : []), "YT", "NT", "NU"];')
sub('${QC_ENABLED ? ", QC" : ""} + federal','${QC_ENABLED ? ", QC" : ""}, YT, NT, NU + federal')
sub('"Newfoundland and Labrador", "Quebec"]','"Newfoundland and Labrador", "Quebec", '+T+']',0)
sub('"Pick where the person lives. In the territories, we list only Canada-wide programs."','"Pick where the person lives. Programs differ by province and territory."')
sub('"Indiquez où la personne habite. Pour les territoires, seuls les programmes offerts partout au Canada sont listés."','"Indiquez où la personne habite. Les programmes varient selon la province et le territoire."')
sub('({ value, label, sub: t("res.nationalOnly") })),','({ value, label })),')
sub('  ...(QC_ENABLED ? [{ key: "Quebec", label: "Quebec" }] : []),','  ...(QC_ENABLED ? [{ key: "Quebec", label: "Quebec" }] : []),\n  { key: "Yukon", label: "Yukon" },\n  { key: "Northwest Territories", label: "Northwest Territories" },\n  { key: "Nunavut", label: "Nunavut" },')
sub('["SK", "Saskatchewan", "Saskatchewan"]];','["SK", "Saskatchewan", "Saskatchewan"], ["YT", "Yukon", "Yukon"], ["NT", "Northwest Territories", "Territoires du Nord-Ouest"], ["NU", "Nunavut", "Nunavut"]];')
sub('["Saskatchewan", "Saskatchewan"]]);','["Saskatchewan", "Saskatchewan"], ["Yukon", "Yukon"], ["Northwest Territories", "Territoires du Nord-Ouest"], ["Nunavut", "Nunavut"]]);')
sub('const places = [...COVERED_PROVINCES, ...territories];','const places = [...COVERED_PROVINCES.filter(code => !TERRITORY_CODES.includes(code)), ...territories];')
sub('provincial programs in ${SCOPE_LABEL_LONG}, plus ${localCount} city and regional programs. If you live in another province or territory, you will only see federal programs.','provincial and territorial programs in ${SCOPE_LABEL_LONG}, plus ${localCount} city and regional programs. We do not list city programs in the territories yet.')
sub('  { value: "cpp-disability", label: "CPP disability benefit" },','  { value: "yt-social-assistance", province: "YT", label: "Social Assistance" },\n  { value: "yt-supplementary-allowance", province: "YT", label: "Yukon Supplementary Allowance" },\n  { value: "nt-income-assistance-disability", province: "NT", label: "Income Assistance for Seniors and Persons with Disabilities" },\n  { value: "nt-income-assistance", province: "NT", label: "Income Assistance" },\n  { value: "nu-income-assistance", province: "NU", label: "Income Assistance" },\n  { value: "cpp-disability", label: "CPP disability benefit" },')
sub('"pe-severe-permanent-disability-benefit": "loan",','"pe-severe-permanent-disability-benefit": "loan", "nt-mobility-modifications": "loan", "nt-seniors-home-repair": "loan", "nt-seniors-aging-in-place": "loan", "nu-home-renovation": "loan", "nt-child-benefit": "income", "nu-child-benefit": "income",')
open(A,'w').write(a)
p='research/207-shorts/shorts-applied.json'; s=open(p).read(); k=s.rstrip().rindex('}')
add=',\n'.join('  %s: {\n    "short": %s,\n    "who": ["you", "program"],\n    "reason": "Territorial record, its own rule (2027-01-01)"\n  }'%(json.dumps(g),json.dumps(h)) for g,h in shorts)
s=s[:k].rstrip()+',\n'+add+'\n}\n'; json.loads(s); open(p,'w').write(s)
# i18n
p='public/i18n.js'; s=open(p).read()
for o,n in [('"res.nationalOnly": "Canada-wide programs only"','"res.nationalOnly": "Canada-wide programs only"'),
 ('"res.territories": "For the territories, these results list only Canada-wide programs. For other help:"','"res.territories": "We list Canada-wide and territorial programs, but not city programs here yet. For other help:"'),
 ('"res.territories": "Pour les territoires, ces résultats présentent seulement les programmes offerts partout au Canada. Pour obtenir d’autre aide :"','"res.territories": "Nous présentons les programmes pancanadiens et territoriaux, mais pas encore les programmes municipaux ici. Pour obtenir d’autre aide :"'),
 ('federal and provincial programs and selected local programs to check. In the territories, we list only Canada-wide programs. Get','federal, provincial and territorial programs and selected local programs to check. Get'),
 ('des programmes fédéraux, provinciaux et certains programmes locaux à vérifier. Pour les territoires, nous listons seulement les programmes offerts partout au Canada. Consultez','des programmes fédéraux, provinciaux et territoriaux et certains programmes locaux à vérifier. Consultez'),
 ('...(qc ? ["QC"] : [])].join(" · ")','...(qc ? ["QC"] : []), "Yn", "T.N.-O.", "Nt"].join(" · ")'),
 ('...(qc ? ["Québécois"] : [])].join(" et ")','...(qc ? ["Québécois"] : []), "Yukonnais", "Ténois", "Nunavummiut"].join(" et ")'),
 ('...(qc ? ["du Québec"] : [])].join(" et ")','...(qc ? ["du Québec"] : []), "du Yukon", "des Territoires du Nord-Ouest", "du Nunavut"].join(" et ")'),
 ('...(qc ? ["québécois"] : []), "fédéraux et municipaux"]','...(qc ? ["québécois"] : []), "territoriaux", "fédéraux et municipaux"]'),
 ('...(qc ? ["Québec"] : [])].join(" ou ")','...(qc ? ["Québec"] : []), "Yukon", "Territoires du Nord-Ouest", "Nunavut"].join(" ou ")'),
 ('...(qc ? ["Quebec"] : []), "federal, and municipal"]','...(qc ? ["Quebec"] : []), "territorial", "federal, and municipal"]')]:
    assert s.count(o)==1,(s.count(o),o); s=s.replace(o,n)
open(p,'w').write(s)
# scripts
p='scripts/gen-data-packs.js'; s=open(p).read()
s=s.replace('"PE", "NL", "QC"];','"PE", "NL", "QC", "YT", "NT", "NU"];',1).replace('"Newfoundland and Labrador", "Quebec"];','"Newfoundland and Labrador", "Quebec", '+T+'];',1).replace('CITIES_BY_PROVINCE[p].includes','(CITIES_BY_PROVINCE[p] || []).includes'); open(p,'w').write(s)
p='scripts/gen-guide-pages.js'; s=open(p).read(); o='"Newfoundland and Labrador", "Quebec"].includes'; assert o in s
s=s.replace(o,'"Newfoundland and Labrador", "Quebec", '+T+'].includes'); open(p,'w').write(s)
p='scripts/gen-benefits-context.js'; s=open(p).read()
s=s.replace(' In the territories, AbilityFinder lists federal programs only.',' In the territories, AbilityFinder lists federal and territorial programs, but no city programs.').replace('...ctx.__CITIES[code].filter','...(ctx.__CITIES[code] || []).filter'); open(p,'w').write(s)
p='src/index.js'; s=open(p).read()
for o,n in [(' || (place.territory && !row.federal)',''),(' || (onlyFederal && !row.federal)',''),('  const onlyFederal = places.some(place => place.territory);\n','')]:
    assert s.count(o)==1,o; s=s.replace(o,n)
i=s.index('When you answer in French, do not give the 1-800-959-8281'); print(repr(s[i-200:i+420])); open(p,'w').write(s)
