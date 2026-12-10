# Scarica personaggi CC0 (Quaternius) da itch.io
import re, os, sys, time, requests, traceback
LOG=open('tools/fetch_chars.log','w')
def log(*a): LOG.write(' '.join(str(x) for x in a)+'\n'); LOG.flush(); print(*a)
os.makedirs('raw_chars', exist_ok=True)
S=requests.Session(); S.headers['User-Agent']='Mozilla/5.0 (X11; Linux x86_64)'
def itch(game, want):
    base=f'https://quaternius.itch.io/{game}'
    for t in range(5):
        p=S.get(base,timeout=60).text
        m=re.search(r'name="csrf_token" value="([^"]+)"',p)
        if m: break
        time.sleep(3)
    csrf=m.group(1)
    ids=re.findall(r'data-upload_id="(\d+)"',p)
    j=S.post(base+'/download_url',data={'csrf_token':csrf},timeout=60).json()
    dp=S.get(j['url'],timeout=60).text
    ups=re.findall(r'data-upload_id="(\d+)"[^>]*>.*?<strong[^>]*class="name"[^>]*>([^<]+)<',dp,re.S)
    log(game,'uploads',ups)
    for uid,name in ups:
        if want and want not in name: continue
        jj=S.post(f'{base}/file/{uid}?source=view_game&as_props=1&after_download_lightbox=true',data={'csrf_token':csrf},timeout=60).json()
        if 'url' not in jj: log('fail',jj); continue
        r=S.get(jj['url'],timeout=900); fn=re.sub(r'[^A-Za-z0-9._-]','_',name)
        open('raw_chars/'+fn,'wb').write(r.content); log('saved',fn,len(r.content))
for g,w in [('universal-base-characters','Standard')]:
    try: itch(g,w)
    except Exception as e: log('itch fail',g,e,traceback.format_exc())
