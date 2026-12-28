import re,pathlib
s=pathlib.Path('../../public/data.js').read_text();p=list(re.finditer(r'^    "?id"?: "([^"\n]+)"',s,re.M));D={};S={};A={};N={}
for m,n in zip(p,p[1:]+[None]):
 i=m[1];r=s[m.start():n.start() if n else None];a=re.search(r'"?amount"?:\s*"([^"\n]+)',r);u=re.search(r'"?source"?:\s*"([^"\n]+)',r)
 if not a or not u:continue
 D[i]=r;S[i]=u[1];A[i]=a[1];N[i]=s[:m.start()+a.start(1)].count('\n')+1
