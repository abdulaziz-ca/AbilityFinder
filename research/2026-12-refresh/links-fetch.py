import json,subprocess,re,html,sys,time,concurrent.futures as cf
from urllib.parse import urljoin
j=json.load(open('link-health-2026-12-28.json'));rows=j['broken']+j['unreachable']
def fetch(pair):
 k,u=pair
 f=open('snapshots/'+k+'.txt','x');print(u,'Fetched 2026-12-28',sep='\n',file=f)
 for n in range(2):
  p=subprocess.run(['curl','-LsS','--max-time','22','--compressed','-A','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36','-w','\n%{http_code} %{url_effective}',u],capture_output=True)
  b,_,s=p.stdout.rpartition(b'\n');s=s.decode(errors='replace');print(s,p.stderr.decode().strip(),file=f,flush=True)
  if not s.startswith(('5','000')):break
  if not n:time.sleep(10)
 if b.startswith(b'%PDF'):t=subprocess.run(['pdftotext','-','-'],input=b,capture_output=True).stdout.decode(errors='replace');a=[]
 else:
  h=re.sub(r'(?is)<(script|style|svg)\b.*?</\1>','',b.decode(errors='replace'));a=re.findall(r"""(?i)href=["']([^"']+)""",h);t=html.unescape(re.sub('<[^>]+>',' ',re.sub('(?i)</(?:p|tr|li|h.|div|a)>','\n',h)))
 t='\n'.join(' '.join(x.split()) for x in t.splitlines() if x.strip());print(t,'LINKS',*dict.fromkeys(urljoin(s[4:],html.unescape(x)) for x in a),sep='\n',file=f);print(k,s[:3],t[:60],flush=True)
if __name__=='__main__':
 pairs=[('links-'+str(i),r['url']) for i,r in enumerate(rows) if i] if len(sys.argv)>1 else [l.strip().split(' ',1) for l in sys.stdin if l.strip()];list(cf.ThreadPoolExecutor(7).map(fetch,pairs))
