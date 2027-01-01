"""python3 fondo.py foto.jpg alturas.png hd web: the ground of the general map.
foto: aerial photo (PNOA, IGN) and alturas: metres+1000 (16 bit), both on the 5400x4608 px grid at zoom 12 that meta.json describes.
Writes the photo in four blocks, a first lighter one, the light of a low sun with its cast shadows, and the relief of the whole area."""
import cv2,numpy as np,sys,math,os
F,H_,HD,WEB=sys.argv[1:5]
im=cv2.imread(F).astype(np.float32)/255;h=cv2.imread(H_,-1).astype(np.float32)-1000
prov=cv2.imread(f'{WEB}/prov.png');eus=cv2.resize(prov.max(2),(5400,4608))>127
# the sea is what lies at zero and is joined to the top of the picture (reservoirs and estuary flats stay land)
low=(cv2.GaussianBlur(h,(0,0),1.2)<.6).astype(np.uint8);n,lab=cv2.connectedComponents(low[::2,::2]);sea=cv2.resize((lab==lab[2,1300]).astype(np.uint8),(5400,4608),interpolation=cv2.INTER_LINEAR)>0
sea=cv2.morphologyEx(sea.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5)))>0;h[sea]=0;h=np.maximum(h,0)
# where the survey has no photo (the far bank of the Bidasoa) the ground borrows the colour of its height
Y,X=np.ogrid[:4608,:5400];hueco=(X>5085)&(Y<1090)&~sea&~eus
rng=np.random.RandomState(2);no=cv2.GaussianBlur(rng.rand(4608,5400).astype(np.float32),(0,0),6);no=(no-no.mean())/no.std()
im[hueco&~sea]=(np.array([.20,.36,.29],np.float32)*(1+.10*no[...,None]))[hueco&~sea]
# colour: the survey's greens come out harsh; bring them to the tone of the hills on the front pages
g=im@np.array([.114,.587,.299],np.float32);s=g[...,None]+(im-g[...,None])*.74
ex=np.clip(s[...,2]-s[...,1],0,None);s[...,2]-=.5*ex;s[...,0]-=.10*ex;s*=np.array([.98,.95,1.04],np.float32);s=np.clip((s-.06)*1.16,0,1)**.94
s[sea]=(.20,.15,.07)
out=(np.clip(s,0,1)*255).astype(np.uint8)
for j in range(2):
  for i in range(2):cv2.imwrite(f'{HD}/g_{i}_{j}.webp',out[j*2304:(j+1)*2304,i*2700:(i+1)*2700],[cv2.IMWRITE_WEBP_QUALITY,64])
cv2.imwrite(f'{WEB}/relief.webp',cv2.resize(out,(1800,1536),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,58])
# light: a low sun from the south-west over the relief as the map draws it (1.9 times as tall)
W2,H2=2700,2304;q=cv2.resize(h,(W2,H2),interpolation=cv2.INTER_AREA)*1.9;mp=55.948
az,alt=math.radians(238),math.radians(27);L=np.array([math.sin(az)*math.cos(alt),-math.cos(az)*math.cos(alt),math.sin(alt)])  # x east, y south
gx=cv2.Sobel(q,cv2.CV_32F,1,0,ksize=3)/(8*mp);gy=cv2.Sobel(q,cv2.CV_32F,0,1,ksize=3)/(8*mp);nn=np.sqrt(1+gx*gx+gy*gy);lam=np.clip((-gx*L[0]-gy*L[1]+L[2])/nn,0,None)
dx,dy=-math.sin(az),math.cos(az);S=q.copy();M=np.float32([[1,0,dx],[0,1,dy]]);dz=math.tan(alt)*mp
for k in range(70):S=np.maximum(q,cv2.warpAffine(S,M,(W2,H2),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)-dz)
sh=np.clip(1-(S-q)/45,0,1);sh=cv2.GaussianBlur(sh,(0,0),.8)
ao=np.clip(.5+(q-cv2.GaussianBlur(q,(0,0),14))/620,0,1)
li=np.clip(lam/L[2]*.5*(.12+.88*sh),0,1)*(.72+.28*ao*1.4)
se=cv2.resize(sea.astype(np.float32),(W2,H2),interpolation=cv2.INTER_AREA);li=li*(1-se)+.5*se
orla=cv2.GaussianBlur(1-se,(0,0),16)*se   # shallow water by the coast
cv2.imwrite(f'{WEB}/luz.webp',np.dstack([orla*2,se,li]).clip(0,1).__mul__(255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
# relief: the whole area at its height on the 140 m step the model stands on, which melts away towards the coast
def alturas(f,w,hh,st):
  o=cv2.imread(f);O=o[...,2].astype(np.float32)*256+o[...,1]-1000
  d=cv2.distanceTransform(1-cv2.resize(sea.astype(np.uint8),(1350,1152),interpolation=cv2.INTER_NEAREST),cv2.DIST_L2,5)*111.9
  xs=(np.arange(w)*st).clip(0,5399);ys=(np.arange(hh)*st).clip(0,4607);b=cv2.GaussianBlur(h,(0,0),st/2.6)[np.ix_(ys,xs)]
  D=cv2.resize(d,(5400,4608))[np.ix_(ys,xs)];se_=sea[np.ix_(ys,xs)];pl=140*np.clip(D/2600,0,1)
  e=cv2.GaussianBlur(cv2.erode(eus.astype(np.uint8),np.ones((31,31))).astype(np.float32),(0,0),9)[np.ix_(ys,xs)]
  new=np.where(se_,-14,b+pl*(1-e)+(pl)*e);v=(new+1000).round().clip(0,65535).astype(int);print(f,new.min(),new.max(),'dif con la anterior',np.median(np.abs(new-O)[e>.9]))
  cv2.imwrite(f,np.dstack([np.zeros_like(v),v&255,v>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
if os.environ.get('ALTURAS','1')=='1':alturas(f'{HD}/g_h.png',901,769,6);alturas(f'{WEB}/height.png',675,576,8)
