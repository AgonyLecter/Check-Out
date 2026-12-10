# Scarica personaggi e animazioni CC0 (Quaternius) da OpenGameArt e itch.io
import re, os, sys, json, requests, zipfile, io, traceback
LOG=open('tools/fetch_chars.log','w')
def print(*a):
    LOG.write(' '.join(str(x) for x in a)+'\n'); LOG.flush(); sys.stdout.write(' '.join(str(x) for x in a)+'\n')
os.makedirs('raw_chars', exist_ok=True)
S=requests.Session(); S.headers['User-Agent']='Mozilla/5.0 (X11; Linux x86_64)'
def oga(name):
    u='https://opengameart.org/sites/default/files/'+name; r=S.get(u,timeout=300); print(name,r.status_code,len(r.content)); 
    if r.ok: open('raw_chars/'+name,'wb').write(r.content)
def itch(game, want):
    base=f'https://quaternius.itch.io/{game}'; p=S.get(base,timeout=60).text
    csrf=re.search(r'name="csrf_token" value="([^"]+)"',p) or re.search(r'csrf_token" content="([^"]+)"',p)
    csrf=csrf.group(1); j=S.post(base+'/download_url',data={'csrf_token':csrf},timeout=60).json(); print(game,'download page',j.get('url'))
    dp=S.get(j['url'],timeout=60).text; print('page len',len(dp), re.findall(r'upload_id[^>]{0,80}',dp)[:6]); key=requests.utils.unquote(j['url'].rstrip('/').split('/')[-1])
    ups=re.findall(r'data-upload_id="(\d+)"[^>]*>.*?<strong[^>]*class="name"[^>]*>([^<]+)<',dp,re.S) or re.findall(r'data-upload_id="(\d+)"',dp)
    print('uploads',ups); print('KEYS',re.findall(r'.{0,60}(?:key|Key|token).{0,120}',dp)[:12]); print('SCRIPTS',re.findall(r'new I\.\w+\([^;]{0,600}',dp)[:4])
    keys=[key]+[k for k in re.findall(r'"key":"([^"]+)"',dp)]
    for u in ups:
        uid,name=(u if isinstance(u,tuple) else (u,''))
        if want and want not in name: continue
        jj={}
        for k in keys:
          for enc in (k, requests.utils.quote(k,safe='')):
            u=f'{base}/file/{uid}?source=game_download&key={enc}'
            jj=S.post(u,data={'csrf_token':csrf},headers={'X-Requested-With':'XMLHttpRequest','Referer':j['url']},timeout=60).json(); print('try',enc[:20],jj)
            if 'url' in jj: break
          if 'url' in jj: break
        if 'url' not in jj: continue
        r=S.get(jj['url'],timeout=900); fn=re.sub(r'[^A-Za-z0-9._-]','_',name or uid)
        open('raw_chars/'+fn,'wb').write(r.content); print('saved',fn,len(r.content))
for g,w in [('universal-base-characters','Standard'),('modular-character-outfits-fantasy','Standard')]:
    try: itch(g,w)
    except Exception as e: print('itch fail',g,e,traceback.format_exc())
