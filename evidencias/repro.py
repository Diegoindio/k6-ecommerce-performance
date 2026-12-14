import json, time, urllib.request, sys
B='http://localhost:3000'
def call(method, path, body=None, token=None):
    h={'Content-Type':'application/json'}
    if token: h['Authorization']='Bearer '+token
    req=urllib.request.Request(B+path, data=json.dumps(body).encode() if body is not None else None, headers=h, method=method)
    t=time.time()
    try:
        r=urllib.request.urlopen(req); code=r.status; txt=r.read().decode()
    except urllib.error.HTTPError as e: code=e.code; txt=e.read().decode()
    return code, (time.time()-t)*1000, txt
_,_,t=call('POST','/auth/login',{'email':'cliente50@ecommerce.local','password':'123456'}); tok=json.loads(t)['token']
def scenario(label):
    print(f'--- {label} ---')
    for m,p,needs in [('GET','/products?page=3&limit=20',False),('GET','/search/products?q=notebook&page=1&limit=10',False),('POST','/orders',True),('GET','/orders',True)]:
        if p=='/orders' and m=='POST':
            call('DELETE','/cart',token=tok); call('POST','/cart/items',{'productId':10,'quantity':1},tok)
        c,ms,txt=call(m,p,token=tok if needs else None)
        print(f'{m} {p:45s} -> HTTP {c} em {ms:7.1f} ms | {txt[:70]}')
scenario(sys.argv[1])
