import json,sys,subprocess,math,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
EO='/home/claude/eo';W,H=1080,1920;Y=(255,206,46);C=(255,253,244);K=(12,38,48)
from fontTools.ttLib import TTFont
import os
if not os.path.exists('a.ttf'):
    f=TTFont(EO+'/web/fonts/archivo.woff2');f.flavor=None;f.save('a.ttf')
def F(s,w):
    f=ImageFont.truetype('a.ttf',s);ax=f.get_variation_axes();f.set_variation_by_axes([w if b'eight' in a['name'] or a['maximum']>=800 else a['default'] for a in ax]);return f
R={}
for p in glob.glob(EO+'/data/rutas/*.json'):
    r=json.load(open(p));R[r['id']]=r
def hav(a,b):
    la=math.radians((a[1]+b[1])/2);return math.hypot((a[0]-b[0])*111.32*math.cos(la),(a[1]-b[1])*110.57)
def mt(x):return f'{x:,}'.replace(',','.')+' m'

def text(d,xy,s,f,fill,anchor='la',sw=0):d.text(xy,s,font=f,fill=fill,anchor=anchor)
def pill(n,e,st):
    f=F(38 if st else 32,750);g=F(30 if st else 27,500);w=f.getlength(n)+(14+g.getlength(e) if e else 0)+36;h=64 if st else 54
    im=Image.new('RGBA',(int(w)+4,h+40),(0,0,0,0));d=ImageDraw.Draw(im);bg=Y if st else C;d.rounded_rectangle((0,0,w,h),12,fill=bg+(245,));cx=w/2;d.line((cx,h,cx,h+34),fill=bg+(255,),width=4)
    d.text((18,h/2),n,font=f,fill=K,anchor='lm')
    if e:d.text((18+f.getlength(n)+14,h/2),e,font=g,fill=K,anchor='lm')
    return im
def run(i,title,sub,end,only=None):
    r=R[i];D=json.load(open(f'{EO}/web/vuelo/{i}.json'));n=D['n'];st=D['step'];U=D['u']
    T=r['track'];c=[0]
    for a,b in zip(T,T[1:]):c.append(c[-1]+hav(a,b))
    oab=r['type']=='oab';L=c[-1];total=r['km']
    if oab and abs(L-total)<abs(L*2-total):  # track holds the way back
        half=min(range(len(c)),key=lambda j:abs(c[j]-L/2));T=T[:half+1];c=c[:half+1];L=c[-1]
    sc=(total/2 if oab else total)/L;ele=[p[2] for p in T]
    print(i,'track',round(L,2),'km',total,'oab',oab)
    lab=[]
    for p in D['pts']:
        k=p['k'];v=p.get('v') or []
        if not v:continue
        if k=='s':q=(r['start'].split(' (')[0],'',1)
        elif k[0]=='w' and k[1:].isdigit():q=(r['way'][int(k[1:])][0],'',1)
        elif k=='top':
            if '–' in r['name'] or r.get('way'):continue
            q=(r['name'],r['top'],1)
        else:
            o=R.get(k[2:])
            if not o or '–' in o['name']:continue
            q=(o['name'].split(' · ')[0],o['top'].replace('≈ ','~'),0)
        lab.append((v,pill(*q),q[2],[0.]));
    # static layer
    S=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(S)
    sh=np.zeros((H,W),np.float32);yy=np.arange(H)
    a=np.clip(1-yy/620,0,1)**1.3*.62+np.clip((yy-1130)/500,0,1)**1.2*.8
    shade=(1-np.repeat(a[:,None],W,1)[...,None]).astype(np.float32);dark=np.array(K,np.float32)*(1-shade)
    x0=64;f=F(104,800)
    size=104
    while F(size,800).getlength(title)>W-2*x0-20:size-=4
    d.text((x0,210),title,font=F(size,800),fill=C);d.text((x0,210+size+22),sub,font=F(42,560),fill=C)
    # profile
    px0,px1,py0,py1=x0,W-190,1395,1475;lo,hi=min(ele),max(ele);hi=max(hi,lo+60)
    P=[(px0+(px1-px0)*a/L,py1-(py1-py0)*(e-lo)/(hi-lo)) for a,e in zip(c,ele)]
    d.polygon([(px0,py1+10)]+P+[(px1,py1+10)],fill=C+(70,));d.line(P,fill=C+(230,),width=4,joint='curve')
    done=S.copy().crop((0,0,1,1))
    PD=Image.new('RGBA',(W,H),(0,0,0,0));q=ImageDraw.Draw(PD);q.polygon([(px0,py1+10)]+P+[(px1,py1+10)],fill=Y+(150,));q.line(P,fill=Y+(255,),width=6,joint='curve')
    d.text((x0,1502),'euskadioinez.com',font=F(40,750),fill=Y)
    d.text((x0,1556),'© geoEuskadi, Gobierno Vasco (CC BY 4.0). Maqueta 3D con foto aérea',font=F(23,500),fill=C)
    E=Image.new('RGBA',(W,H),K+(236,));e=ImageDraw.Draw(E);y=640
    for s,z,w,col in end:
        while F(z,w).getlength(s)>W-2*x0-60:z-=2
        y+=34 if col==Y else 0;e.text((x0,y),s,font=F(z,w),fill=col);y+=int(z*1.32)
    e.text((x0,1556),'© geoEuskadi, Gobierno Vasco (CC BY 4.0)',font=F(23,500),fill=C)
    hold=75;tot=n+hold;big=F(64,780);sm=F(40,560)
    dec=subprocess.Popen(['ffmpeg','-v','error','-i',f'/tmp/v1/{i}-v.av1.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=-1)
    if only is None:enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest','-c:v','libx264','-preset','medium','-crf','20','-maxrate','14M','-bufsize','20M','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','96k','-movflags','+faststart',f'euskadi-oinez-{i}.mp4'],stdin=-1)
    fr=None
    for t in range(tot):
        b=dec.stdout.read(W*H*3) if t<n else b''
        if len(b)==W*H*3:fr=np.frombuffer(b,np.uint8).reshape(H,W,3)
        ff=min(t,n-1)/st;j=min(len(U)-2,int(ff));u=U[j]+(U[j+1]-U[j])*min(1,ff-j);use=[];draw=[]
        for v,im,stt,al in lab:
            on=False;pos=None
            for s0,l in v:
                m=len(l)//2-1;z=ff-s0
                if z<0 or z>m:continue
                g=min(max(m-1,0),int(z));w=z-g;x=l[g*2]+(l[g*2+2]-l[g*2])*w if m else l[0];yv=l[g*2+1]+(l[g*2+3]-l[g*2+1])*w if m else l[1];pos=(x,yv);on=True;break
            if pos:
                gap=14 if stt else 4;bx=(pos[0]-im.width/2,pos[1]-im.height-gap,pos[0]+im.width/2,pos[1]-gap)
                if bx[0]<24 or bx[2]>W-24 or bx[1]<400 or bx[3]>1270:on=False
                if on and any(bx[0]<o[2]+8 and bx[2]>o[0]-8 and bx[1]<o[3] and bx[3]>o[1] for o in use):on=False
                if on:use.append(bx)
                al.append((bx[0],bx[1]));del al[1:-1]
            al[0]=min(1,al[0]+.12) if on else max(0,al[0]-.12)
            if al[0]>0 and pos:draw.append((im,bx,al[0]))
        if only is not None and t not in only:continue
        im=Image.fromarray((fr*shade+dark).astype(np.uint8))
        for p,bx,o in draw:
            if o<1:p=p.copy();p.putalpha(p.getchannel('A').point(lambda z:int(z*o)))
            im.paste(p,(round(bx[0]),round(bx[1])),p)
        im.paste(S,(0,0),S)
        xp=px0+(px1-px0)*u;g=PD.crop((0,py0-10,int(xp)+1,py1+12));im.paste(g,(0,py0-10),g)
        kk=u*L;h=np.interp(kk,c,ele);h=float(r['top'].split()[0].replace('.','')) if u>.995 and i=='txindoki' else h;d=ImageDraw.Draw(im);yy1=py1-(py1-py0)*(h-lo)/(hi-lo);d.ellipse((xp-12,yy1-12,xp+12,yy1+12),fill=Y,outline=K,width=4)
        s=f'{kk*sc:.1f} km'.replace('.',',');d.text((x0,1372),s,font=big,fill=C,anchor='ls');d.text((x0+230,1372),mt(round(float(h))),font=sm,fill=C,anchor='ls')
        q=min(1,max(0,(t-(tot-100))/12))
        if q:
            e=Image.blend(Image.new('RGBA',(W,H),(0,0,0,0)),E,q) if q<1 else E;im.paste(e,(0,0),e)
        if only is not None:im.save(f'{i}-{t}.png')
        else:enc.stdin.write(im.tobytes())
    if only is None:enc.stdin.close();enc.wait()
    dec.kill()
def fin(a):return [(a,92,800,C),('La ruta, el vuelo y el GPX,',50,560,C),('gratis y sin registro:',50,560,C),('euskadioinez.com',84,800,Y)]
V={'sopela':('Sopela–Plentzia','8,7 km, +240 m, unas 2 h 30'),'zumaia':('Getaria–Zumaia','5,6 km, +170 m, unas 1 h 45'),'nervion':('Salto del Nervión','3,8 km ida y vuelta, +30 m, 1 h'),'txindoki':('Txindoki','9,6 km ida y vuelta, +955 m, 5 h 15')}
if __name__=='__main__':
    o=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
    for i in sys.argv[1].split(','):run(i,*V[i],fin(V[i][0]),o)
