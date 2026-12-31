"""python3 lote.py out id…: portraits with the photographic mesh, from the cameras in cams.json"""
import sys;from malla import *;from malla import _C
from PIL import Image
O=sys.argv[1]+'/';os.makedirs(O,exist_ok=True);K=json.load(open(D+'/cams.json'));esc=float(os.environ.get('ESC','1'))
for i in sys.argv[2:]:
  t0=time.time();BY[0]=0;[_C.pop(u) for u in list(_C) if '/nodes/' in u]
  try:
    load(i)
    for k in 'wt':
      q=dict(K[i][k]);q['W']=int(q['W']*esc);q['Hh']=int(q['Hh']*esc);q['spp']=4;p=P(**q);st=paint(p);im=tone(render(p));a=Image.fromarray(im)
      if k=='w':a.save(O+i+'.avif',quality=60,speed=5);a.resize((720,405),Image.LANCZOS).save(O+i+'.s.avif',quality=50,speed=5)
      else:a.save(O+i+'.t.avif',quality=58,speed=5)
      print(i,k,st,f'{BY[0]/1e6:.0f} MB',round(time.time()-t0),'s',flush=True)
  except Exception as e:print('ERR',i,repr(e),flush=True)
