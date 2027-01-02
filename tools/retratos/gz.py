import sys;sys.argv=['x'];from cam import *
from PIL import Image
load('gaztelugatxe');K=json.load(open('cams.json'))['gaztelugatxe'];T=list(XY(-2.7849,43.4471))+[0]
def mk(az,dist,z,fw,ft,pw,pt,dx=0,sun=(200,20)):
  o={}
  a=math.radians(az);tx,ty=T[0]+OFF[0],T[1]+OFF[1]
  for k in 'wt':
    q=dict(K[k]);q.update(cx=tx-math.sin(a)*dist,cy=ty-math.cos(a)*dist,cz=z,yaw=a+dx,sunaz=math.radians(sun[0]),sunalt=math.radians(sun[1]),pitch=math.radians(-2),fov=math.radians(fw if k=='w' else ft),shift=pw if k=='w' else pt,misth=20.,mist=0.0);o[k]=q
  return o
OFF=(0,0)
if __name__=='__main__':
  print(T)
  ims=[];m=mk(94,900,34,19,42,.16,.02,-.085,(228,24))
  for k in 'wt':
    q=dict(m[k]);z=700/q['W'] if k=='w' else 394/q['W'];q['W']=int(q['W']*z);q['Hh']=int(q['Hh']*z);q['spp']=1;im=tone(render(P(**q)));b=Image.new('RGB',(q['W'],q['Hh']),(120,160,190));a=Image.fromarray(im);b.paste(a,(0,0),a);ims.append(b)
  s=Image.new('RGB',(1100,700));s.paste(ims[0],(0,0));s.paste(ims[1],(705,0));s.save('/tmp/sheet.png')
  K['w'].update(m['w']);K['t'].update(m['t']);json.dump(m,open('/tmp/gzcam.json','w'))
