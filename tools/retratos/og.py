# share cards: the hill with its name behind it, 1200x630
import json,os,glob,re,numpy as np
from PIL import Image,ImageDraw,ImageFont
O='/home/claude/foto/out/';D='/home/claude/eo/web/og/';os.makedirs(D,exist_ok=True);C='/home/claude/eo/web/mt/'
S={'clear':['1a4a7c','3a7db0','8db6c6','e8cfb0','f3dfc6'],'eve':['173763','46659a','a78fa6','efa87c','f8d0a4']};W,H=1200,630
def F(s,w):f=ImageFont.truetype('/tmp/archivo.ttf',int(s));f.set_variation_by_axes([800,w]);return f
for f in sorted(glob.glob('/home/claude/eo/data/rutas/*.json')):
  r=json.load(open(f));i=r['id']
  if r.get('of') or not os.path.exists(O+i+'.json') or os.path.exists(D+i+'.jpg') and os.path.exists(C+i+'.c.avif'):continue
  J=json.load(open(O+i+'.json'));im=Image.open(O+i+'.avif').convert('RGBA').resize((1200,675),Image.LANCZOS);oy=0
  g=J['w'];hy=g['h']*675;c=[[int(x[k:k+2],16) for k in(0,2,4)] for x in S['eve' if J['sun'][0]>200 else 'clear']];y=np.arange(H)/max(hy,120);bg=np.stack([np.interp(y,[0,.42,.72,.94,1.1],[q[k] for q in c]) for k in range(3)],-1)
  o=Image.fromarray(np.repeat(bg[:,None],W,1).astype(np.uint8));d=ImageDraw.Draw(o);n=r['name'].replace(' · ',' ');rg=np.interp(np.linspace(3,93,60),range(97),g['r'])/1000*675;best=None
  w=n.replace('–','– ').split(' ');opts=[[n]]+[[' '.join(w[:k]).replace('– ','–'),' '.join(w[k:]).replace('– ','–')] for k in range(1,len(w))]
  for ls in opts:
    for wd in (62,75,90,105,125):
      z=[min(420,1128/ (F(200,wd).getlength(t)/200)) for t in ls]
      for k in (1,.9,.8,.7,.6,.5):
        q=[s*k for s in z];cap=q[-1]*.695;b=rg.min()+cap*.1
        while b<500 and np.maximum(0,b-rg).mean()/cap<(.19 if len(ls)<2 else .10) and (b-np.sort(rg)[5])/cap<(.48 if len(ls)<2 else .34):b+=3
        for dy in (0,30,55):
          top=b+dy-sum(s*.695 for s in q)-q[0]*.055-sum(s*.15 for s in q[1:])
          if top>=34:
            a=sum(s*.695*F(200,wd).getlength(t)/200*s for s,t in zip(q,ls))*(1-.07*(len(ls)-1));
            if best is None or a>best[0]:best=(a,ls,wd,q,top,dy)
            break
        else:continue
        break
  _,ls,wd,q,y,dy=best
  for j,(t,s) in enumerate(zip(ls,q)):
    y+=s*(.15 if j else .055)+s*.695;d.text((W/2,y),t,font=F(s,wd),fill=(255,253,244),anchor='ms')
  o.paste(im,(0,dy),im);o.crop((0,0,W,H)).resize((720,378),Image.LANCZOS).save(C+i+'.c.avif',quality=54,speed=5);ov=Image.new('L',(1,H));[ov.putpixel((0,k),int(max(0,(k-400)/230)*205)) for k in range(H)];o.paste((12,38,48),(0,0,W,H),ov.resize((W,H)));d=ImageDraw.Draw(o)
  d.text((36,H-30),f"{str(r['km']).replace('.',',')} km    +{r['gain']} m    {r['time'].replace('≈ ','')}",font=F(54,66),fill='white',anchor='ls');d.text((W-36,H-32),'Euskadi oinez',font=F(34,72),fill=(255,205,0),anchor='rs')
  o.save(D+i+'.jpg',quality=84,progressive=True)
print(len(os.listdir(D)))
