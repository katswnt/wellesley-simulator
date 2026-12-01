"""Draw the original surface patterns used by the Tower Court Great Hall study."""
from math import cos, pi, sin
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw, ImageFont

SIZE = 512
FONTS = Path('/usr/share/fonts/truetype/dejavu')
rng = Random(1915)


def field(ink):
    image = Image.new('RGB', (SIZE, SIZE), ink)
    return image, ImageDraw.Draw(image)


def diamond(d, x, y, w, h, col, outline=None):
    d.polygon([(x-w, y), (x, y-h), (x+w, y), (x, y+h)], fill=col, outline=outline)


def flower(d, x, y, r, color, center):
    for i in range(8):
        a = i*pi/4
        dx, dy = r*.52*cos(a), r*.52*sin(a)
        d.ellipse((x+dx-r*.36, y+dy-r*.36, x+dx+r*.36, y+dy+r*.36), fill=color)
    d.ellipse((x-r*.27, y-r*.27, x+r*.27, y+r*.27), fill=center)


def rug():
    wine, blue, gilt, rose, ivory = '#732d3a', '#233141', '#bd9471', '#bd7070', '#d8b990'
    img, d = field(wine)
    for i, col, w in [(1, ivory, 2), (4, blue, 3), (8, rose, 3), (13, gilt, 2), (17, blue, 20),
                      (38, ivory, 2), (42, '#8f4d44', 4), (48, gilt, 2)]:
        d.rectangle((i,i,511-i,511-i), outline=col, width=w)
    for n in range(17,502,15):
        for x,y in [(n,27), (n,484), (27,n), (484,n)]:
            if n%2: flower(d,x,y,6,rose,ivory)
            else: diamond(d,x,y,6,4,gilt)
    for row,y in enumerate(range(72,458,24)):
        for col,x in enumerate(range(69+(row%2)*9,457,24)):
            d.line([(x-9,y+3),(x-3,y-3),(x+6,y-5),(x+11,y-2)],fill='#987050')
            d.ellipse((x+3,y-8,x+8,y-5),fill='#894f44')
            flower(d,x-5,y+2,4,ivory if (row+col)%3==0 else rose,blue)
    for x,y,w,h in [(256,256,91,114), (256,137,14,29), (256,375,14,29)]:
        for scale,col in [(1,gilt),(.94,blue),(.84,rose),(.77,blue),(.56,'#965344'),(.42,ivory),(.33,blue)]:
            pts=[]
            for i in range(64):
                a=i*2*pi/64; lobes=.83+.17*cos(8*a)
                pts.append((x+cos(a)*w*scale*lobes,y+sin(a)*h*scale*lobes))
            d.polygon(pts,fill=col)
        flower(d,x,y,w*.12,gilt,rose)
    for n in range(44000):
        x,y=rng.randrange(512),rng.randrange(512)
        c=img.getpixel((x,y));shift=rng.choice([-13,-8,8,13])
        d.point((x,y),fill=tuple(min(255,max(0,c0+shift)) for c0 in c))
    return img


def oak():
    img,d=field('#573624')
    for x in range(SIZE):
        c=int(7*sin(x*.094)+4*sin(x*.39)+3*sin(x*1.3));d.line((x,0,x,512),fill=(87+c,55+c,36+c))
    for x in range(0,SIZE,128):
        for y in [0,256]:
            for inset,c,w in [(0,'#473123',5),(4,'#72513c',4),(9,'#3e2a20',4),(13,'#694534',3),(17,'#62402d',3)]:
                d.rectangle((x+inset,y+inset,x+126-inset,y+254-inset),outline=c,width=w)
            for i in range(21):
                xp=x+22+i*4+rng.randint(-1,1)
                xy=[(xp+2*sin(t*.047+i*4),y+t) for t in range(22,234,4)]
                d.line(xy,fill=rng.choice(['#593725','#61402e','#51311f']))
    return img


def fit(d, text, box, font, ink, back=None):
    im=Image.new('L',(1000,145)); draw=ImageDraw.Draw(im)
    draw.text((2,0),text,font=font,fill='white',stroke_width=0)
    clip=im.getbbox()
    if clip:
        mask=im.crop(clip).resize((box[2]-box[0],box[3]-box[1]),Image.Resampling.LANCZOS)
        d.bitmap((box[0],box[1]),mask,fill=ink)


def tablet():
    img,d=field('#a68757')
    for _ in range(28000):
        x,y=rng.randrange(512),rng.randrange(512);v=rng.randint(-25,20)
        d.point((x,y),fill=(168+v,141+v,94+v))
    for n,col in [(1,'#725936'),(5,'#e3c485'),(9,'#88704b')]:
        d.rectangle((n,n,511-n,511-n),outline=col,width=2)
    for y in range(9,495,14):
        flower(d,25,y,8,'#b9a065','#594831')
        d.line([(11,y+3),(31,y-4),(40,y-11)],fill='#6e5633',width=2)
    font=ImageFont.truetype(str(FONTS/'DejaVuSerif.ttf'),72)
    lines=['OST HONOUR AND','GRATITUDE WELLES','LEY COLLEGE CHERISH','ES THE NAME OF',
           'ELLEN STEBBINS JAMES','WHOSE SYMPATHY WITH','THE IDEALS OF THE FOUND','ERS OF THE COLLEGE AND',
           'GENEROUS INTEREST IN','THE HIGH TASKS OF SCHOL','ARSHIP ARE EXPRESSED','IN ENDURING FORM IN THE',
           'GIFT OF THIS BUILDING','FOR THE SERVICE OF LEARN','ING AND THE GREATER','GLORY OF GOD']
    for i,line in enumerate(lines):
        x=156 if i<4 else 55
        fit(d,line,(x,16+i*30,495,43+i*30),font,'#803e28' if i==4 else '#433b2d')
    d.ellipse((42,14,146,130),outline='#dbb66e',width=6)
    fit(d,'M',(50,28,136,117),font,'#61442d')
    return img


def leaded_light():
    img,d=field('#dce7df')
    # A new drawn outlook, seen through the glazing in each single-light opening.
    for y in range(512):
        t=y/511
        d.line((0,y,512,y),fill=(int(201+39*t),int(218+22*t),int(225-10*t)))
    for layer in range(3):
        for i in range(470):
            x=rng.randint(-30,541);y=rng.randint(327+layer*30,510)
            r=rng.randint(1,10)
            d.ellipse((x-r,y-r*.49,x+r,y+r*.49),fill=rng.choice(['#c6ceb3','#c1ccad','#b1c1a4','#d5d9b9','#e6e8d4']))
    for x in [-50,75,285,414,580]:
        for side in [-1,1]:
            a=x+rng.randint(-18,22)
            d.line([(x,515),(a,376),(a+side*31,315),(a+side*49,287)],fill='#969984',width=3)
            for _ in range(45):
                px=a+side*42+rng.gauss(0,33);py=rng.gauss(324,17)
                d.ellipse((px-4,py-2,px+5,py+2),fill=rng.choice(['#acba9c','#a3b29a','#c1c8a4']))
    for x in [0,168,343,510]:
        d.line((x,0,x,512),fill='#7b8077',width=3)
    for y in [0,85,177,270,362,453,510]:
        d.line((0,y,511,y),fill='#858880',width=3)
    # Grisaille border, lead rondel and a small original shield motif.
    d.rectangle((13,4,498,508),outline='#898b7c',width=3)
    cx,cy=256,215
    for rx,ry,c in [(103,33,'#726e60'),(97,31,'#eee8c8'),(88,28,'#767d78'),(80,26,'#e1d4a1'),(56,19,'#829998')]:
        d.ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=c)
    d.polygon([(225,205),(286,205),(279,220),(257,230),(231,222)],fill='#aabfc1',outline='#786e53')
    d.line((232,208,273,222),fill='#a1914d',width=5)
    return img


def frieze():
    img,d=field('#593826')
    for i,c in [(1,'#3e281c'),(11,'#996d46'),(19,'#493021'),(425,'#39251c'),(441,'#8b6041'),(463,'#3c281d')]:
        d.rectangle((0,i,512,i+7),fill=c)
    for x in range(0,520,64):
        for start in [x-22,x+8]:
            d.arc((start,107,start+51,350),213,340,fill='#aa7a4f',width=7)
            d.arc((start,117,start+51,354),213,340,fill='#38271e',width=6)
        diamond(d,x+30,288,12,48,'#77543a','#32291e')
    return img


def stone_lace():
    img,d=field('#aa977a')
    d.rectangle((0,0,511,18),fill='#dac8a9')
    for k in range(5):
        x=k*102+51
        d.polygon([(x-42,448),(x-42,213),(x,110),(x+42,213),(x+42,448)],fill='#8c785d',outline='#ddcbb0',width=5)
        for r,ink in [(31,'#c8b594'),(21,'#938167'),(13,'#dac7a3')]:
            d.ellipse((x-r,166,x+r,166+2*r),outline=ink,width=4)
        for xx in [x-39,x+39]:
            d.rectangle((xx-4,58,xx+5,466),fill='#d4c0a1')
            d.polygon([(xx-9,86),(xx,25),(xx+9,86)],fill='#e2cfaa')
            for a in range(61,440,41): d.ellipse((xx-8,a,xx+8,a+8),fill='#a89472')
        d.line([(x-36,381),(x-30,327),(x-16,303),(x,270),(x+16,303),(x+30,327),(x+36,381)],fill='#dcccae',width=11)
        d.polygon([(x-19,481),(x,448),(x+19,481),(x,507)],fill='#d5c0a0')
    return img


if __name__ == '__main__':
    out=Image.new('RGB',(1536,1024))
    for i,fn in enumerate([rug,oak,tablet,leaded_light,frieze,stone_lace]):
        out.paste(fn(),((i%3)*512,(i//3)*512))
    path=Path(__file__).resolve().parents[1]/'dist/assets/great-hall-finishes.webp'
    out.resize((960,640),Image.Resampling.LANCZOS).save(path,'WEBP',quality=29,method=6)
