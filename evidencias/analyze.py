import json, collections, datetime as dt
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
W=5
dur=collections.defaultdict(lambda: collections.defaultdict(list))
err=collections.defaultdict(lambda: collections.defaultdict(lambda:[0,0]))
reqs=collections.Counter(); t0=None
for line in open(__import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'reports/metrics.json'):
    d=json.loads(line)
    if d.get('type')!='Point': continue
    m=d['metric']; p=d['data']
    if m not in('http_req_duration','app_errors','http_reqs'): continue
    t=dt.datetime.fromisoformat(p['time']).timestamp()
    if t0 is None: t0=t
    b=int((t-t0)//W)*W; ep=p['tags'].get('endpoint')
    if m=='http_req_duration': dur[ep][b].append(p['value'])
    elif m=='app_errors': e=err[ep][b]; e[0]+=p['value']; e[1]+=1
    else: reqs[b]+=1
bins=sorted(reqs)
rps=[reqs[b]/W for b in bins]
targets=['GET /products','GET /search/products','POST /orders','GET /orders']
ctrl=['GET /products/:id','POST /cart/items']
fig,ax=plt.subplots(figsize=(11,4.5)); ax2=ax.twinx()
ax2.fill_between(bins,rps,color='#ddd',label='req/s (total API)'); ax2.set_ylabel('req/s total na API')
for ep,c in zip(['GET /products','GET /search/products','GET /products/:id'],['#c0392b','#e67e22','#27ae60']):
    xs=[b for b in bins if dur[ep][b]]; ys=[sum(dur[ep][b])/len(dur[ep][b]) for b in xs]; ax.plot(xs,ys,color=c,lw=2,label=ep)
ax.axhline(400,ls='--',color='k',lw=1,label='SLO 400 ms'); ax.set_zorder(ax2.get_zorder()+1); ax.patch.set_visible(False)
ax.set_xlabel('tempo de teste (s)'); ax.set_ylabel('latência média (ms) por janela de 5s'); ax.set_title('Latência média por endpoint x carga total')
ax.legend(loc='upper left',fontsize=8); fig.tight_layout(); fig.savefig('latencia.png',dpi=130)
fig,ax=plt.subplots(figsize=(11,4.5)); ax2=ax.twinx()
ax2.fill_between(bins,rps,color='#ddd'); ax2.set_ylabel('req/s total na API')
for ep,c in zip(['POST /orders','GET /orders','POST /cart/items'],['#c0392b','#8e44ad','#27ae60']):
    xs=[b for b in bins if err[ep][b][1]]; ys=[100*err[ep][b][0]/err[ep][b][1] for b in xs]; ax.plot(xs,ys,color=c,lw=2,marker='o',ms=3,label=ep)
ax.axhline(1,ls='--',color='k',lw=1,label='SLO 1%'); ax.set_zorder(ax2.get_zorder()+1); ax.patch.set_visible(False)
ax.set_xlabel('tempo de teste (s)'); ax.set_ylabel('% erros 5xx por janela de 5s'); ax.set_title('Taxa de erros da aplicação por endpoint x carga total')
ax.legend(loc='upper left',fontsize=8); fig.tight_layout(); fig.savefig('erros.png',dpi=130)
# faixa de carga
def band(r): return '<=10' if r<=10 else '10-30' if r<=30 else '30-60' if r<=60 else '60-100' if r<=100 else '>100'
order=['<=10','10-30','30-60','60-100','>100']
tab={}
for ep in targets+ctrl:
    row={}
    for bnd in order:
        bs=[b for b in bins if band(reqs[b]/W)==bnd]
        ds=[v for b in bs for v in dur[ep][b]]; es=[err[ep][b] for b in bs]
        n=sum(e[1] for e in es); f=sum(e[0] for e in es)
        row[bnd]=(len(ds), sum(ds)/len(ds) if ds else None, 100*f/n if n else None)
    tab[ep]=row
json.dump({'bins':bins,'rps':rps,'tab':tab,'maxrps':max(rps)},open('analysis.json','w'),indent=1)
for ep,row in tab.items():
    print(ep, {k:(v[0], round(v[1],1) if v[1] is not None else None, round(v[2],1) if v[2] is not None else None) for k,v in row.items()})
print('max rps',max(rps))
