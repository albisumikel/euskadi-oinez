import asyncio,time
from playwright.async_api import async_playwright
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
U='http://localhost:8765'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
        async def page(w,h,m=False):
            c=await b.new_context(locale='es-ES',viewport={'width':w,'height':h},is_mobile=m,has_touch=m);g=await c.new_page();g.set_default_timeout(60000);g.er=[];cnt={};g.cnt=cnt;g.on('response',lambda r:'geo.euskadi' in r.url and cnt.__setitem__(r.status,cnt.get(r.status,0)+1) or ('geo.euskadi' in r.url and r.status!=200 and g.er.append(str(r.status)+r.url[-70:])));g.on('requestfailed',lambda r:g.er.append('F'+r.url[-80:]+str(r.failure)));g.on('console',lambda m:m.type=='error' and g.er.append(m.text[:200]))
            g.on('pageerror',lambda e:g.er.append(str(e)[:200]));return g
        async def ready(g,t=90):
            a=time.time()
            while time.time()-a<t:
                if 'geoEuskadi' in (await g.evaluate("document.querySelector('#credit').textContent")):return round(time.time()-a,1)
                await g.wait_for_timeout(700)
            return 'NO'
        async def shot(g,n):
            try:await g.screenshot(path=f's/{n}.jpg',type='jpeg',quality=80)
            except Exception as e:print('shot',n,str(e)[:80])
        async def part(n,f):
            try:await f()
            except Exception as e:print('ERR',n,str(e)[:300],flush=True)
        async def libre():
            g=await page(1100,760);await g.goto(U+'/mapa/');await g.wait_for_timeout(15000);await shot(g,'mapa0')
            await g.mouse.move(600,375)
            for _ in range(16):await g.mouse.wheel(0,-260);await g.wait_for_timeout(500)
            print('mapa libre',await ready(g));await g.wait_for_timeout(25000);await shot(g,'mapa1')
            for _ in range(8):await g.mouse.wheel(0,-200);await g.wait_for_timeout(500)
            await g.wait_for_timeout(25000);await shot(g,'mapa2');print(await g.evaluate('window.__mal&&__mal.stats'),g.er,flush=True);await g.context.close()
        async def ruta(m):
            g=await page(*((390,844) if m else (1100,760)),bool(m));await g.goto(U+'/rutas/anboto/');await g.wait_for_timeout(5000)
            await g.locator('.onm:visible').first.click();print('ruta',m,await ready(g));await g.wait_for_timeout(20000);await shot(g,f'ruta{m}');print(g.er,flush=True);await g.context.close()
        async def fin(i,m=0):
            g=await page(*((390,844) if m else (1100,760)),bool(m));await g.goto(U+f'/rutas/{i}/');await g.wait_for_timeout(5000)
            if m:
                await g.locator('.wkh .cta:visible').first.click();await g.wait_for_timeout(45000)
            else:
                await g.evaluate("u=>{const e=document.querySelector('#wk'),t=e.offsetTop+e.closest('.sheet').offsetTop;scrollTo(0,t+100+(e.offsetHeight-innerHeight)*u)}",.95);await g.wait_for_timeout(90000)
            await shot(g,f'fin_{i}{m}');print(i,m,await g.evaluate('document.querySelector("#credit").textContent+document.documentElement.scrollWidth'),await g.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.includes('geo.eus')).reduce((a,e)=>{const k=(e.startTime/30000|0)*30;a[k]=(a[k]||0)+1;return a},{})"),g.cnt,len(g.er),g.er[:14],flush=True);await g.context.close()
        for i,m in (('zarautz',0),('anboto',0),('salburua',0),('zarautz',1)):await part(i,lambda:fin(i,m))
        await b.close()
asyncio.run(main())
