"""Draw the simulator's original branch and flower sprites. Run with Pillow."""
from PIL import Image, ImageDraw
from pathlib import Path
from math import sin, cos, pi
import random

TILE = 224
SIZE = TILE * 2
ROOT = Path(__file__).resolve().parents[1]
TYPES = ['broadleaf','berry','hydrangea','smoke','fir','cypress','juniper','mugo',
         'goldenrod','globe','aster','grasses','herbs','fern','rose','pitcher']
def art(kind, seed):
    rng = random.Random(seed)
    im = Image.new('RGBA',(SIZE,SIZE))
    draw = ImageDraw.Draw(im)
    rnd = rng.uniform
    def pt(x,y): return (round((.5+x)*SIZE),round((.985-y)*SIZE))
    def tint(rgb,gain): return tuple(max(0,min(255,int(v*gain))) for v in rgb)
    def line(x,y,u,v,color,w): draw.line((pt(x,y),pt(u,v)),fill=color,width=max(1,round(w*SIZE)))
    def dot(x,y,r,color):
        a,b=pt(x-r,y+r);c,d=pt(x+r,y-r)
        draw.ellipse((a,b,c,d),fill=color)
    def leaf(x,y,u,v,w,rgb):
        dx,dy=u-x,v-y;l=(dx*dx+dy*dy)**.5 or 1;nx,ny=-dy/l*w,dx/l*w
        mid=(x+.52*dx,y+.52*dy)
        draw.polygon([pt(x,y),pt(mid[0]+nx,mid[1]+ny),pt(u,v),pt(mid[0]-nx,mid[1]-ny)],fill=rgb)
        if w>.008:line(x+.16*dx,y+.16*dy,u-.10*dx,v-.10*dy,tint(rgb,1.12),.0018)
    if kind in ['broadleaf','berry','hydrangea','smoke','rose']:
        base={'broadleaf':(76,112,55),'berry':(103,129,64),'hydrangea':(83,120,64),'smoke':(113,75,75),'rose':(101,128,55)}[kind]
        ends=[]
        for i in range(23):
            x=rnd(-.09,.09);y=rnd(.0,.13);ex=rnd(-.435,.435);ey=rnd(.38,.90)-abs(ex)*.25
            line(x,y,ex,ey,(97,85,57),rnd(.003,.010))
            for j in range(1,10):
                t=j/10;cx=x+(ex-x)*t;cy=y+(ey-y)*t
                sign=(-1)**j;u=cx+sign*rnd(.025,.105);v=cy+rnd(.013,.08)
                line(cx,cy,u,v,(113,111,61),.004)
                for k in range(5):
                    q=k/5;bx=cx+(u-cx)*q;by=cy+(v-cy)*q
                    leaf(bx,by,bx+sign*rnd(.025,.075),by+rnd(-.015,.07),rnd(.010,.020),tint(base,rnd(.65,1.33)))
            ends.append((ex,ey))
        for x,y in ends:
            if kind=='hydrangea':
                for j in range(41):
                    a=rnd(0,pi*2);r=rnd(0,.045);dot(x+cos(a)*r,y+.024+sin(a)*r*.8,rnd(.005,.012),tint((193,194,146),rnd(.74,1.18)))
            if kind in ('berry','rose') and rng.random()<.65:
                for j in range(4):dot(x+rnd(-.023,.023),y+rnd(-.02,.018),rnd(.006,.010),tint((61,73,99) if kind=='berry' else (164,75,46),rnd(.8,1.18)))
    elif kind in ('fir','cypress','mugo','juniper'):
        base={'fir':(100,138,132),'cypress':(139,155,69),'mugo':(72,111,77),'juniper':(82,126,119)}[kind]
        spray=kind in ('mugo','juniper')
        for k in range(24 if spray else 14):
            cx=rnd(-.26,.26) if spray else rnd(-.15,.15)
            h=rnd(.36,.92)*(1-.7*abs(cx));bx=cx+rnd(-.08,.08)
            line(bx,0,cx,h,(90,91,65),.009)
            for i in range(24):
                t=.025+i/26;u=bx+(cx-bx)*t;y=t*h
                for sign in (-1,1):
                    spread=(1-t)**.53*rnd(.12,.29);ex=u+sign*spread;ey=y+rnd(.01,.075)
                    line(u,y,ex,ey,tint(base,.67),.008)
                    for j in range(15):
                        f=j/15;x=u+(ex-u)*f;v=y+(ey-y)*f
                        l=rnd(.012,.046)*(1-f*.38);shade=tint(base,rnd(.67,1.28)*(1+.11*t))
                        leaf(x,v,x+sign*l*.55,v+l,.0035,shade)
                        leaf(x,v,x+sign*l*.66,v-l*.5,.003,shade)
    elif kind in ('goldenrod','globe','aster','grasses'):
        base=(107,131,63) if kind!='globe' else (95,126,100)
        for j in range(38 if kind=='grasses' else 30):
            x=rnd(-.26,.26);ex=max(-.44,min(.44,x+rnd(-.23,.23)));h=rnd(.39,.91)-abs(ex)*.13
            line(x,0,ex,h,tint(base,rnd(.7,1.2)),rnd(.0025,.0065))
            for q in range(7):
                k=rnd(.10,.75);u=x+(ex-x)*k;v=k*h;sgn=(-1)**q
                leaf(u,v,u+sgn*rnd(.02,.08),v+rnd(.016,.13),rnd(.003,.014),tint(base,rnd(.67,1.32)))
            if kind=='goldenrod':
                for b in range(7):
                    lev=b/7;sgn=(-1)**b;spread=(1-lev)*rnd(.018,.065)
                    for f in range(8):
                        t=f/7;dot(ex+sgn*spread*t,h-.07+.09*lev+.01*sin(t*pi),rnd(.004,.009),tint((212,170,54),rnd(.76,1.22)))
            elif kind=='globe':
                r=rnd(.015,.027);dot(ex,h,r,(99,119,140))
                for b in range(48):
                    a=rnd(0,pi*2);l=rnd(0,r);dot(ex+cos(a)*l,h+sin(a)*l,rnd(.0018,.0046),tint((166,170,190),rnd(.8,1.26)))
            elif kind=='aster':
                for b in range(4):
                    u=ex+rnd(-.03,.03);v=h+rnd(-.03,.013)
                    for m in range(8):
                        a=m*pi/4;dot(u+cos(a)*.008,v+sin(a)*.008,.005,tint((171,156,196),rnd(.8,1.18)))
                    dot(u,v,.0036,(215,184,82))
            else:
                for b in range(10):
                    f=b/10;u=ex+.025*sin(f*pi);v=h-.08+f*.10
                    leaf(u,v,u+rnd(-.014,.014),v+.014,.003,tint((173,159,105),rnd(.75,1.13)))
    elif kind=='fern':
        for j in range(22):
            x=rnd(-.07,.07);ex=rnd(-.43,.43);h=rnd(.35,.93)
            for k in range(19):
                t=k/19;u=x+(ex-x)*t;v=h*sin(t*pi*.56)
                un=x+(ex-x)*(k+1)/19;vn=h*sin((k+1)/19*pi*.56)
                line(u,v,un,vn,(107,133,74),.003)
                for sign in [-1,1]:
                    l=(1-t)*.073+.005;leaf(u,v,u+sign*l,v+rnd(.018,.061),.007,tint((89,129,76),rnd(.68,1.25)))
    else:
        for j in range(68):
            x=rnd(-.30,.30);v=rnd(.30,.90)*(1-.62*abs(x));u=x+rnd(-.08,.08)
            if kind=='pitcher':
                leaf(x,0,u,v,rnd(.010,.030),tint((139,115,67),rnd(.77,1.23)))
                dot(u,v,.014,(131,69,52))
            else:
                y=rnd(.04,.34);line(x,0,u,y,(105,126,77),.004)
                leaf(u,y,u+rnd(-.14,.14),v,rnd(.019,.05),tint((113,143,103),rnd(.69,1.23)))
    return im.resize((TILE,TILE),Image.Resampling.LANCZOS)

atlas=Image.new('RGBA',(TILE*4,TILE*4))
for i,kind in enumerate(TYPES):atlas.paste(art(kind,4813+113*i),(i%4*TILE,i//4*TILE))
atlas.resize((512,512),Image.Resampling.LANCZOS).save(
    ROOT/'dist/assets/garden-planting.webp',format='WEBP',quality=55,alpha_quality=64,method=6)
