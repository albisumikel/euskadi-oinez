// heightfield portrait renderer: raking sun, sky light, valley mist, transparent sky
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>
typedef struct{float x,y,z;}V;
typedef struct{int w,h;double x0,y0,cs;float*d;}G;       // heights, metres
typedef struct{int w,h;double x0,y0,cs;uint8_t*d;int n;uint8_t*m[8];int mw[8],mh[8];}T; // rgb with mips
static G N,F,A; static T tx[8]; static int nt=0;
void set_near(int w,int h,double x0,double y0,double cs,float*d){N=(G){w,h,x0,y0,cs,d};}
void set_far(int w,int h,double x0,double y0,double cs,float*d){F=(G){w,h,x0,y0,cs,d};}
void set_ao(int w,int h,double x0,double y0,double cs,float*d){A=(G){w,h,x0,y0,cs,d};}
void clear_tex(){for(int i=0;i<nt;i++)for(int k=1;k<tx[i].n;k++)free(tx[i].m[k]);nt=0;}
void add_tex(int w,int h,double x0,double y0,double cs,uint8_t*d){T*t=&tx[nt++];t->w=w;t->h=h;t->x0=x0;t->y0=y0;t->cs=cs;t->d=d;t->m[0]=d;t->mw[0]=w;t->mh[0]=h;t->n=1;
 for(int k=1;k<7;k++){int W=t->mw[k-1]/2,H=t->mh[k-1]/2;if(W<4||H<4)break;uint8_t*o=malloc((size_t)W*H*3),*s=t->m[k-1];int sw=t->mw[k-1];
  #pragma omp parallel for
  for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int c=0;c<3;c++){size_t a=((size_t)2*y*sw+2*x)*3+c;o[((size_t)y*W+x)*3+c]=(s[a]+s[a+3]+s[a+sw*3]+s[a+sw*3+3]+2)/4;}
  t->m[k]=o;t->mw[k]=W;t->mh[k]=H;t->n=k+1;}}
static inline float gs(const G*g,double x,double y){double u=(x-g->x0)/g->cs,v=(y-g->y0)/g->cs;if(u<0)u=0;if(v<0)v=0;if(u>g->w-1.001)u=g->w-1.001;if(v>g->h-1.001)v=g->h-1.001;int i=u,j=v;float a=u-i,b=v-j;const float*p=g->d+(size_t)j*g->w+i;return (p[0]*(1-a)+p[1]*a)*(1-b)+(p[g->w]*(1-a)+p[g->w+1]*a)*b;}
static inline int in(const G*g,double x,double y){return x>g->x0&&y>g->y0&&x<g->x0+(g->w-1)*g->cs&&y<g->y0+(g->h-1)*g->cs;}
static inline float H(double x,double y){return in(&N,x,y)?gs(&N,x,y):gs(&F,x,y);}
float hh(double x,double y){return H(x,y);}
static float hsh(int x,int y){uint32_t n=x*374761393u+y*668265263u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffffff)/16777216.f;}
static float vn(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return (hsh(i,j)*(1-a)+hsh(i+1,j)*a)*(1-b)+(hsh(i,j+1)*(1-a)+hsh(i+1,j+1)*a)*b;}
static float fbm(float x,float y){return vn(x,y)*.5f+vn(x*2.1f+5,y*2.1f+9)*.27f+vn(x*4.3f+1,y*4.3f+7)*.15f+vn(x*8.7f,y*8.7f)*.08f;}
static float L[256];static void initL(){for(int i=0;i<256;i++){float v=i/255.f;L[i]=v<=.04045f?v/12.92f:powf((v+.055f)/1.055f,2.4f);}}
static inline float ss(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static __thread float bW;static int texs(double x,double y,float fp,float*o){ // sharpest first; blends across patch edges
 bW=0;float w=1;o[0]=o[1]=o[2]=0;for(int k=0;k<nt&&w>.002f;k++){T*t=&tx[k];double u=(x-t->x0)/t->cs,v=(y-t->y0)/t->cs;if(u<1||v<1||u>t->w-2||v>t->h-2)continue;
  double e=fmin(fmin(u/t->w,1-u/t->w),fmin(v/t->h,1-v/t->h));float a=k==nt-1?1:ss(0,.07f,e);if(k==nt-1)bW=w;float l=log2f(fmaxf(1,fp/t->cs));if(l>t->n-1.001f)l=t->n-1.001f;int k0=l;float f=l-k0;
  for(int q=0;q<2;q++){int m=k0+q;if(m>=t->n)m=t->n-1;float wt=q?f:1-f;if(wt<=0)continue;double s=1<<m,U=(u+.5)/s-.5,Vv=(v+.5)/s-.5;int W=t->mw[m],Hh=t->mh[m];if(U<0)U=0;if(Vv<0)Vv=0;if(U>W-1.01)U=W-1.01;if(Vv>Hh-1.01)Vv=Hh-1.01;int i=U,j=Vv;float aa=U-i,bb=Vv-j;uint8_t*p=t->m[m]+((size_t)j*W+i)*3,*r=p+W*3;
   for(int c=0;c<3;c++)o[c]+=w*a*wt*((L[p[c]]*(1-aa)+L[p[c+3]]*aa)*(1-bb)+(L[r[c]]*(1-aa)+L[r[c+3]]*aa)*bb);}
  w*=1-a;}
 return w<.99f;}

// sky openness over a coarse grid
void ao_grid(int w,int h,double x0,double y0,double cs,float*o){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){double x=x0+i*cs,y=y0+j*cs;float z=H(x,y),s=0;for(int d=0;d<16;d++){double a=d*M_PI/8,cx=cos(a),sy=sin(a);float mx=0;for(double t=30;t<4500;t*=1.38){float q=(H(x+cx*t,y+sy*t)-z)/t;if(q>mx)mx=q;}float sn=mx/sqrtf(1+mx*mx);s+=1-sn;}o[j*w+i]=s/16;}}
typedef struct{double cx,cy,cz,yaw,pitch,fov;double sunaz,sunalt;double mistz,misth,mist,hazed;double shift;int W,Hh,spp;double snow;double maxd;}P;
static float march(double ox,double oy,double oz,V d,double t0,double tmax,float px,float zmax){double t=t0,pt=t0;for(int i=0;i<900;i++){double z=oz+d.z*t;if(d.z>0&&z>zmax)return -1;double x=ox+d.x*t,y=oy+d.y*t;float g=z-H(x,y)+(t*t)/(2*6371000.0*1.15);if(g<0){double a=pt,b=t;for(int k=0;k<9;k++){double m=(a+b)/2;double gg=oz+d.z*m-H(ox+d.x*m,oy+d.y*m)+(m*m)/(2*6371000.0*1.15);if(gg<0)b=m;else a=m;}return (a+b)/2;}pt=t;double st=g*.45;double mn=t*px*.9+1.5;if(st<mn)st=mn;t+=st;if(t>tmax)return -1;}return -1;}
static float shadow(double x,double y,double z,V s){float r=1;double t=9;for(int i=0;i<150&&t<16000;i++){float g=z+s.z*t-H(x+s.x*t,y+s.y*t);float q=.5f+g/(t*.022f+3);if(q<r){r=q;if(r<=0)return 0;}if(z+s.z*t>1650)break;t+=fmax(6,fmin(g*.6,t*.09+5));}return r>1?1:r;}
static V nrm(double x,double y,double e){float a=H(x+e,y)-H(x-e,y),b=H(x,y+e)-H(x,y-e);V n={-a/(2*e),-b/(2*e),1};float l=sqrtf(n.x*n.x+n.y*n.y+1);n.x/=l;n.y/=l;n.z/=l;return n;}
static void basis(const P*p,V*f,V*r,V*u){double cp=cos(p->pitch);*f=(V){sin(p->yaw)*cp,-cos(p->yaw)*cp,sin(p->pitch)};*r=(V){cos(p->yaw),sin(p->yaw),0};*u=(V){-sin(p->yaw)*sin(p->pitch),cos(p->yaw)*sin(p->pitch),cp};}
// project points; visibility by marching back to the camera
void project(const P*p,int n,const double*in3,float*out){V f,r,u;basis(p,&f,&r,&u);double k=1/tan(p->fov/2);for(int i=0;i<n;i++){double x=in3[i*3]-p->cx,y=in3[i*3+1]-p->cy,z=in3[i*3+2]-p->cz;double D=sqrt(x*x+y*y);z-=D*D/(2*6371000.0*1.15);double a=x*f.x+y*f.y+z*f.z,b=x*r.x+y*r.y,c=x*u.x+y*u.y+z*u.z;float X=(b/a*k*p->Hh/2)+p->W/2.0,Y=p->Hh/2.0-(c/a*k*p->Hh/2)+p->shift*p->Hh;
  double l=sqrt(x*x+y*y+z*z);V d={x/l,y/l,z/l};float t=march(p->cx,p->cy,p->cz,d,20,l*.99-35,.0008f,3000);out[i*3]=a>0?X:-1e6;out[i*3+1]=Y;out[i*3+2]=a>0&&t<0;}}
// depth-only pass for choosing the camera
void depth(const P*p,float*o){V f,r,u;basis(p,&f,&r,&u);double k=tan(p->fov/2);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<p->Hh;j++)for(int i=0;i<p->W;i++){double a=(i+.5-p->W/2.0)/(p->Hh/2.0)*k,b=-((j+.5-p->shift*p->Hh)-p->Hh/2.0)/(p->Hh/2.0)*k;V d={f.x+r.x*a+u.x*b,f.y+r.y*a+u.y*b,f.z+u.z*b};float l=sqrtf(d.x*d.x+d.y*d.y+d.z*d.z);d.x/=l;d.y/=l;d.z/=l;o[j*p->W+i]=march(p->cx,p->cy,p->cz,d,20,p->maxd,2*k/p->Hh,1600);}}
void render(const P*p,float*out){initL();V f,r,u;basis(p,&f,&r,&u);double k=tan(p->fov/2);float px=2*k/p->Hh;V s={sin(p->sunaz)*cos(p->sunalt),-cos(p->sunaz)*cos(p->sunalt),sin(p->sunalt)};
 #pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<p->Hh;j++)for(int i=0;i<p->W;i++){float acc[4]={0};for(int q=0;q<p->spp;q++){static const float jx[4]={.125f,.625f,.375f,.875f},jy[4]={.375f,.125f,.875f,.625f};double a=(i+jx[q&3]-p->W/2.0)/(p->Hh/2.0)*k,b=-((j+jy[q&3]-p->shift*p->Hh)-p->Hh/2.0)/(p->Hh/2.0)*k;
   V d={f.x+r.x*a+u.x*b,f.y+r.y*a+u.y*b,f.z+u.z*b};float l=sqrtf(d.x*d.x+d.y*d.y+d.z*d.z);d.x/=l;d.y/=l;d.z/=l;
   float t=march(p->cx,p->cy,p->cz,d,20,p->maxd,px,1600);float col[3]={0},al=0;float T_end=t>0?t:p->maxd;
   if(t>0){al=1;double x=p->cx+d.x*t,y=p->cy+d.y*t;float z=H(x,y),fp=t*px;V n=nrm(x,y,fmax(in(&N,x,y)?9:75,fp*1.2)),nb=nrm(x,y,40);float o[3];texs(x,y,fp/fmaxf(.35f,fabsf(-d.x*n.x-d.y*n.y-d.z*n.z)+.15f)*.7f,o);
    float bw=bW;int sea=z<.6f;{float l=o[0]*.25f+o[1]*.6f+o[2]*.15f;l=fminf(l,.16f);float k=bw*(.3f+.5f*ss(2500,9000,t));o[0]+=(l*.5f+.050f-o[0])*k;o[1]+=(l*.5f+.066f-o[1])*k;o[2]+=(l*.35f+.034f-o[2])*k;}float lum=o[0]*.25f+o[1]*.6f+o[2]*.15f;
    if(!sea&&fp<12){ // the tree tops and rocks of the photo become small relief
      float e=fmaxf(2.2f,fp),o1[3],o2[3];texs(x+e,y,fp,o1);texs(x,y+e,fp,o2);float g=1.1f/(lum+.05f)*.30f*(1-ss(6,12,fp));float gx=(o1[1]-o[1])*g*2,gy=(o2[1]-o[1])*g*2;gx=gx> .4f?.4f:gx<-.4f?-.4f:gx;gy=gy>.4f?.4f:gy<-.4f?-.4f:gy;n.x-=gx;n.y-=gy;float m=sqrtf(n.x*n.x+n.y*n.y+n.z*n.z);n.x/=m;n.y/=m;n.z/=m;}
    float nd=n.x*s.x+n.y*s.y+n.z*s.z,ng=nb.x*s.x+nb.y*s.y+nb.z*s.z;nd=nd<0?0:nd;nd*=ss(-.05f,.12f,ng);float sh=nd>0?shadow(x,y,z+4,s):0;float ao=in(&A,x,y)?gs(&A,x,y):.85f;ao=powf(ao,1.5f);
    // grade: calmer greens, warmer rock
    float gr=ss(.0f,.10f,o[1]-(o[0]+o[2])*.5f+.03f);float c0=lum+(o[0]-lum)*1.15f,c1=lum+(o[1]-lum)*1.0f,c2=lum+(o[2]-lum)*1.1f;{float g=1.12f/(1+lum*1.1f);c0*=1.12f*g;c1*=1.02f*g;c2*=.92f*g;}(void)gr;
    if(sea){c0=.012f;c1=.05f;c2=.075f;}
    float sl=1-n.z;if(p->snow>0){float sn=ss(p->snow-60,p->snow+140,z+90*(vn(x*.004f,y*.004f)-.5f)-sl*160);c0+=(.8f-c0)*sn;c1+=(.84f-c1)*sn;c2+=(.92f-c2)*sn;}
    float S0=5.0f,S1=3.35f,S2=1.85f,K0=.50f,K1=.74f,K2=1.14f;float bo=(1-n.z)*.25f*fmaxf(0,.6f+.4f*(-n.x*s.x-n.y*s.y));
    col[0]=c0*(S0*nd*sh+K0*ao*(.5f+.5f*n.z)+bo*S0*.18f*ao);col[1]=c1*(S1*nd*sh+K1*ao*(.5f+.5f*n.z)+bo*S1*.18f*ao);col[2]=c2*(S2*nd*sh+K2*ao*(.5f+.5f*n.z)+bo*S2*.18f*ao);
    if(sea){V hv={s.x-d.x,s.y-d.y,s.z-d.z};float m=sqrtf(hv.x*hv.x+hv.y*hv.y+hv.z*hv.z);float w=(fbm(x*.02f,y*.02f)-.5f)*.16f,w2=(fbm(x*.02f+40,y*.02f)-.5f)*.16f;float sp=(hv.x*w+hv.y*w2+hv.z)/m;sp=powf(fmaxf(sp,0),60)*1.2f*sh;float fr=powf(1-fmaxf(-d.z,0),5);col[0]+=sp*4+fr*.30f;col[1]+=sp*3.1f+fr*.48f;col[2]+=sp*2+fr*.72f;}
   }
   // valley mist, lit by the sun, marched; broken up by slow noise
   float tr=1,mi=0;if(p->mist>0){int ns=40;float ju=fmodf(.75487766f*(i+q*37)+.56984029f*(j+q*11),1.f);if(ju<0)ju+=1;for(int m=0;m<ns;m++){float a0=(m+ju)/ns;float tt=a0*a0*fminf(T_end,26000);float dt=2*a0/ns*fminf(T_end,26000);double x=p->cx+d.x*tt,y=p->cy+d.y*tt,z=p->cz+d.z*tt;float nn=fbm(x*.00042f+3,y*.00042f);float top=p->mistz+(nn-.5f)*p->misth*3.2f;float de=ss(top+p->misth*.5f,top-p->misth*.6f,z);if(de<=0)continue;de*=p->mist*(.35f+1.3f*fbm(x*.0016f,y*.0016f+z*.003f));float e=expf(-de*dt);float sh=.55f+.45f*ss(-.6f,1,(z-top)/p->misth+1);mi+=tr*(1-e)*sh;tr*=e;}}
   float hz=expf(-powf(T_end/p->hazed,1.25f));if(t<0)hz=1;else{double x=p->cx+d.x*t,y=p->cy+d.y*t;float e=fminf(fminf(x-F.x0,F.x0+F.w*F.cs-x),fminf(y-F.y0,F.y0+F.h*F.cs-y));hz*=ss(500,12000,e);}
   // premultiplied: haze lets the page's own sky through; mist is solid light
   float M0=1.15f,M1=1.10f,M2=1.10f;float al2=al*hz;float A2=al2*tr+(1-tr);for(int c=0;c<3;c++){float m=(c==0?M0:c==1?M1:M2)*mi*.80f;acc[c]+=col[c]*al2*tr+m;}acc[3]+=A2;}
  for(int c=0;c<4;c++)out[((size_t)j*p->W+i)*4+c]=acc[c]/p->spp;}}
