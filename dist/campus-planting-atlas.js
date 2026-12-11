import {seeded} from './landscape-kit.js';

// The plants of the campus beds and walls, drawn once into a 4 × 4 atlas when the campus is
// built. Each tile is one card: a spray of stems, leaves and flowers seen from the side, on a
// transparent ground. The art is original and drawn here, so the code is its source.
// Petals are drawn in colours whose green does not lead (the bed shader finds them that way
// and redraws them as leaf out of flower); leaves are drawn green.
export const plantTiles=Object.freeze({
  daffodil:0,tulip:1,impatiens:2,marigold:3,
  coneflower:4,hosta:5,daylily:6,mum:7,
  boxwood:8,groundcover:9,azalea:10,hydrangea:11,
  ivy:12,stems:13,catmint:14,grass:15
});
// The bottom eighth of the stems tile is solid mulch, for the soil between the plants.
export const mulchRow=1/8;
export const atlasSize=1024;

export function drawPlantAtlas(ctx,size=atlasSize){
  const tile=size/4;
  ctx.clearRect(0,0,size,size);
  for(const [name,index] of Object.entries(plantTiles)){
    const ox=(index%4)*tile,oy=Math.floor(index/4)*tile,random=seeded(7121+index*131);
    ctx.save();
    ctx.beginPath();ctx.rect(ox,oy,tile,tile);ctx.clip();
    paint[name](pen(ctx,ox,oy,tile,random),random);
    ctx.restore();
  }
}

// x runs from -0.5 to 0.5 across a tile, y from 0 at its foot to 1 at its top.
function pen(ctx,ox,oy,tile,random){
  const X=x=>ox+(.5+x)*tile,Y=y=>oy+(.985-y)*tile,between=(a,b)=>a+(b-a)*random();
  const shade=([r,g,b],gain)=>`rgb(${Math.min(255,Math.round(r*gain))},${Math.min(255,Math.round(g*gain))},${Math.min(255,Math.round(b*gain))})`;
  return {
    between,shade,
    line(x,y,u,v,color,width){
      ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,width*tile);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(X(x),Y(y));ctx.lineTo(X(u),Y(v));ctx.stroke();
    },
    curve(x,y,cx,cy,u,v,color,width){
      ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,width*tile);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(X(x),Y(y));ctx.quadraticCurveTo(X(cx),Y(cy),X(u),Y(v));ctx.stroke();
    },
    dot(x,y,r,color,squash=1){
      ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(X(x),Y(y),r*tile,r*tile*squash,0,0,Math.PI*2);ctx.fill();
    },
    // A pointed leaf from (x,y) to (u,v), w wide at its middle.
    leaf(x,y,u,v,w,color){
      const dx=u-x,dy=v-y,l=Math.hypot(dx,dy)||1,nx=-dy/l*w,ny=dx/l*w,mx=x+.5*dx,my=y+.5*dy;
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(X(x),Y(y));
      ctx.quadraticCurveTo(X(mx+nx*1.4),Y(my+ny*1.4),X(u),Y(v));
      ctx.quadraticCurveTo(X(mx-nx*1.4),Y(my-ny*1.4),X(x),Y(y));ctx.fill();
    },
    poly(points,color){
      ctx.fillStyle=color;ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));ctx.closePath();ctx.fill();
    },
    rect(x,y,u,v,color){ctx.fillStyle=color;ctx.fillRect(X(x),Y(v),(u-x)*tile,(v-y)*tile);}
  };
}

// A five- or six-petalled face-on flower.
function bloom(p,x,y,r,petals,color,eye){
  for(let k=0;k<petals.count;k++){
    const a=k*Math.PI*2/petals.count+petals.turn;
    p.dot(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.48,color,.8);
  }
  if(eye)p.dot(x,y,r*.32,eye);
}

// Strap leaves rising from the foot, for bulbs and daylilies.
function straps(p,count,height,base,spread=.36){
  for(let j=0;j<count;j++){
    const x=p.between(-.16,.16),h=p.between(.45,1)*height,u=x+p.between(-spread,spread);
    p.leaf(x,0,u,h,p.between(.010,.019),p.shade(base,p.between(.72,1.25)));
  }
}

const paint={
  daffodil(p){
    straps(p,22,.62,[92,138,70],.22);
    for(let j=0;j<15;j++){
      const x=p.between(-.32,.32),h=p.between(.5,.86),u=x+p.between(-.06,.06);
      p.line(x*.4,0,u,h,'rgb(96,140,72)',.006);
      const side=p.between(-1,1)>0?1:-1,cx=u+side*.03,pale=j%4===0;
      for(let k=0;k<6;k++){const a=k*Math.PI/3;p.leaf(cx,h,cx+Math.cos(a)*.085,h+Math.sin(a)*.07,.024,p.shade(pale?[250,240,200]:[250,222,96],p.between(.94,1.06)));}
      p.dot(cx+side*.014,h,.036,p.shade([240,164,40],p.between(.92,1.06)),.85);
    }
  },
  tulip(p){
    straps(p,14,.42,[104,140,90],.20);
    const reds=[[214,58,46],[232,104,52],[226,92,118],[200,40,52],[240,168,64]];
    for(let j=0;j<13;j++){
      const x=p.between(-.32,.32),h=p.between(.5,.8),u=x+p.between(-.05,.05),c=reds[Math.floor(p.between(0,reds.length))];
      p.line(x*.5,0,u,h,'rgb(104,138,82)',.007);
      p.poly([[u-.045,h+.075],[u-.05,h+.01],[u-.02,h-.035],[u+.02,h-.035],[u+.05,h+.01],[u+.045,h+.075],[u+.016,h+.05],[u,h+.085],[u-.016,h+.05]],p.shade(c,p.between(.9,1.1)));
      p.poly([[u-.02,h+.06],[u-.03,h],[u,h-.03],[u+.012,h+.02]],p.shade(c,1.18));
    }
  },
  impatiens(p){
    // Low mounds of annual bedding: impatiens and begonias in coral, rose and white.
    for(let j=0;j<60;j++){const x=p.between(-.44,.44),y=p.between(0,.42)*(1-Math.abs(x)*.9);p.leaf(x,y-.06,x+p.between(-.09,.09),y+.04,.03,p.shade([74,120,62],p.between(.7,1.25)));}
    const colors=[[240,104,92],[226,72,110],[250,150,120],[244,226,214],[210,52,72]];
    for(let j=0;j<70;j++){
      const x=p.between(-.42,.42),y=p.between(.06,.5)*(1-Math.abs(x)*.85),c=colors[j%colors.length];
      bloom(p,x,y,p.between(.026,.036),{count:5,turn:p.between(0,1)},p.shade(c,p.between(.9,1.08)),'rgb(250,224,150)');
    }
  },
  marigold(p){
    for(let j=0;j<46;j++){const x=p.between(-.42,.42),y=p.between(0,.5)*(1-Math.abs(x)*.8);p.leaf(x,y-.08,x+p.between(-.08,.08),y+.05,.022,p.shade([88,124,58],p.between(.7,1.2)));}
    const colors=[[246,164,36],[232,118,30],[250,196,58],[214,84,36]];
    for(let j=0;j<44;j++){
      const x=p.between(-.40,.40),y=p.between(.12,.58)*(1-Math.abs(x)*.7),r=p.between(.032,.048),c=colors[j%colors.length];
      p.dot(x,y,r,p.shade(c,.82),.8);p.dot(x,y+r*.18,r*.72,p.shade(c,1.02),.8);p.dot(x,y+r*.3,r*.34,p.shade(c,1.12),.8);
    }
  },
  coneflower(p){
    // Black-eyed Susans and purple coneflowers: late-summer gold and rose on tall stems.
    for(let j=0;j<30;j++){const x=p.between(-.3,.3),y=p.between(.05,.4);p.leaf(x,y-.1,x+p.between(-.12,.12),y+.06,.022,p.shade([82,120,56],p.between(.72,1.2)));}
    for(let j=0;j<20;j++){
      const x=p.between(-.25,.25),h=p.between(.55,.94),u=x+p.between(-.14,.14),rose=j%4===0;
      p.line(x,0,u,h,'rgb(86,118,58)',.0055);
      const c=rose?[206,108,142]:[244,178,40];
      for(let k=0;k<10;k++){const a=k*Math.PI/5+.2;p.leaf(u,h,u+Math.cos(a)*.06,h+Math.sin(a)*(rose?.032:.045)-(rose?.018:0),.011,p.shade(c,p.between(.9,1.08)));}
      p.dot(u,h+.004,.018,rose?'rgb(150,84,40)':'rgb(70,40,26)');
    }
  },
  hosta(p){
    const greens=[[86,128,84],[110,144,94],[96,136,110]];
    for(let j=0;j<5;j++){const x=p.between(-.06,.06),h=p.between(.62,.86),u=x+p.between(-.12,.12);p.line(x,0,u,h,'rgb(98,124,82)',.005);
      for(let k=0;k<7;k++)p.leaf(u,h-k*.035,u+(k%2?.04:-.04),h-k*.035-.03,.009,p.shade([186,160,206],p.between(.9,1.08)));}
    for(let j=0;j<26;j++){
      const a=p.between(.15,Math.PI-.15),l=p.between(.26,.46),x=Math.cos(a)*l*1.05,y=Math.sin(a)*l*.82,c=greens[j%3];
      p.leaf(Math.cos(a)*.04,.02,x,y,.075,p.shade(c,p.between(.74,1.2)));
      if(j%3===1)p.leaf(Math.cos(a)*.06,.03,x*.92,y*.92,.03,p.shade([206,214,150],p.between(.9,1.05)));
    }
  },
  daylily(p){
    straps(p,34,.6,[96,136,62],.4);
    for(let j=0;j<12;j++){
      const x=p.between(-.14,.14),h=p.between(.62,.92),u=x+p.between(-.22,.22);
      p.curve(x,0,u*.7,h*.6,u,h,'rgb(98,132,64)',.005);
      for(let k=0;k<6;k++){const a=k*Math.PI/3+p.between(0,.4);p.leaf(u,h,u+Math.cos(a)*.07,h+Math.sin(a)*.05,.017,p.shade([236,112,34],p.between(.9,1.08)));}
      p.dot(u,h,.012,'rgb(246,196,64)');
    }
  },
  mum(p){
    for(let j=0;j<50;j++){const x=p.between(-.42,.42),y=p.between(0,.5)*(1-Math.abs(x)*.8);p.leaf(x,y-.06,x+p.between(-.08,.08),y+.04,.02,p.shade([72,104,56],p.between(.7,1.2)));}
    const colors=[[194,92,40],[224,150,48],[170,58,46],[232,190,70],[196,110,120]];
    for(let j=0;j<120;j++){
      const x=p.between(-.42,.42),top=.62*(1-x*x*2.2),y=p.between(.2,1)*top,c=colors[Math.floor(j/24)%colors.length];
      bloom(p,x,y,p.between(.018,.026),{count:8,turn:p.between(0,1)},p.shade(c,p.between(.88,1.1)),p.shade(c,.7));
    }
  },
  boxwood(p){
    // A clipped mound of boxwood or yew: small dark leaves packed to a rounded edge.
    p.poly(Array.from({length:25},(_,k)=>{const a=k*Math.PI/24;return [Math.cos(a)*.42,Math.sin(a)*.8];}),'rgb(40,66,38)');
    for(let j=0;j<1100;j++){
      const a=p.between(0,Math.PI),r=Math.sqrt(p.between(0,1)),x=Math.cos(a)*r*.46,y=Math.sin(a)*r*.86;
      p.leaf(x,y,x+p.between(-.03,.03),y+p.between(.012,.034),.011,p.shade([58,92,52],p.between(.62,1.36)));
    }
  },
  groundcover(p){
    // Pachysandra and periwinkle: whorls of leaves in a low, even mat.
    for(let j=0;j<46;j++){
      const x=p.between(-.48,.48),h=p.between(.1,.3);
      p.line(x,0,x+p.between(-.02,.02),h,'rgb(78,104,60)',.004);
      for(let k=0;k<6;k++){const a=k*Math.PI/3+p.between(0,1);p.leaf(x,h,x+Math.cos(a)*.08,h+Math.sin(a)*.05+.012,.022,p.shade([70,112,64],p.between(.7,1.3)));}
    }
    for(let j=0;j<30;j++)bloom(p,p.between(-.46,.46),p.between(.08,.3),.018,{count:5,turn:p.between(0,1)},p.shade([136,132,212],p.between(.9,1.1)),'rgb(232,232,248)');
  },
  azalea(p){
    for(let j=0;j<18;j++){const x=p.between(-.08,.08),ex=p.between(-.44,.44),ey=p.between(.42,.88)-Math.abs(ex)*.3;p.line(x,0,ex,ey,'rgb(108,88,64)',.006);}
    for(let j=0;j<160;j++){
      const a=p.between(.1,Math.PI-.1),r=Math.sqrt(p.between(.05,1)),x=Math.cos(a)*r*.46,y=Math.sin(a)*r*.84;
      p.leaf(x,y,x+p.between(-.05,.05),y+p.between(.02,.05),.016,p.shade([70,108,56],p.between(.68,1.3)));
    }
    const colors=[[226,74,140],[236,108,158],[214,56,108],[244,140,170]];
    for(let j=0;j<90;j++){
      const a=p.between(.15,Math.PI-.15),r=Math.sqrt(p.between(.2,1)),x=Math.cos(a)*r*.44,y=Math.sin(a)*r*.82;
      bloom(p,x,y,p.between(.026,.036),{count:5,turn:p.between(0,1)},p.shade(colors[j%4],p.between(.9,1.08)),'rgb(250,226,200)');
    }
  },
  hydrangea(p){
    for(let j=0;j<16;j++){const x=p.between(-.08,.08),ex=p.between(-.42,.42),ey=p.between(.4,.86)-Math.abs(ex)*.25;p.line(x,0,ex,ey,'rgb(112,104,70)',.006);
      for(let k=0;k<4;k++){const t=.3+k*.17,cx=x+(ex-x)*t,cy=ey*t;p.leaf(cx,cy,cx+(k%2?.08:-.08),cy+.03,.03,p.shade([76,120,62],p.between(.7,1.25)));}}
    // Mopheads in the soft blue and rose of acid and lime soils.
    const colors=[[124,144,214],[150,130,210],[214,140,176],[176,170,226]];
    for(let j=0;j<16;j++){
      const x=p.between(-.38,.38),y=p.between(.45,.9)-Math.abs(x)*.25,c=colors[j%4];
      for(let k=0;k<26;k++){const a=p.between(0,Math.PI*2),r=p.between(0,.06);p.dot(x+Math.cos(a)*r,y+Math.sin(a)*r*.8,p.between(.008,.014),p.shade(c,p.between(.82,1.15)));}
    }
  },
  ivy(p){
    // Boston ivy: three-lobed leaves lying flat on a wall, overlapping to cover the tile.
    for(let j=0;j<480;j++){
      const x=p.between(-.48,.48),y=p.between(.02,.98),s=p.between(.03,.055),c=p.shade([70,112,54],p.between(.66,1.34));
      p.leaf(x,y,x,y+s*1.3,s*.42,c);p.leaf(x,y,x-s*1.05,y+s*.55,s*.32,c);p.leaf(x,y,x+s*1.05,y+s*.55,s*.32,c);
    }
  },
  stems(p){
    // Woody vines branching up a wall, and below them a strip of solid mulch.
    p.rect(-.5,0,.5,mulchRow,'rgb(98,74,52)');
    for(let j=0;j<900;j++)p.dot(p.between(-.5,.5),p.between(0,mulchRow),p.between(.004,.012),p.shade([108,82,56],p.between(.6,1.3)));
    for(let j=0;j<7;j++){
      let x=-.42+j*.14+p.between(-.03,.03),y=mulchRow+.01;
      while(y<.98){
        const u=x+p.between(-.07,.07),v=y+p.between(.05,.09);
        p.line(x,y,u,v,p.shade([106,86,66],p.between(.8,1.15)),.007);
        if(p.between(0,1)<.5)p.line(u,v,u+p.between(-.12,.12),v+p.between(.02,.08),'rgb(118,96,74)',.004);
        x=Math.max(-.47,Math.min(.47,u));y=v;
      }
    }
  },
  catmint(p){
    for(let j=0;j<44;j++){
      const x=p.between(-.3,.3),h=p.between(.35,.7),u=x+p.between(-.2,.2);
      p.curve(x,0,u*.6,h*.6,u,h,'rgb(110,140,110)',.004);
      for(let k=0;k<5;k++)p.leaf(u-(u-x)*k*.15,h-k*.06,u-(u-x)*k*.15+p.between(-.03,.03),h-k*.06+.03,.012,p.shade([146,124,206],p.between(.88,1.12)));
    }
  },
  grass(p){
    // Fountain grass: arching blades with buff plumes.
    for(let j=0;j<60;j++){
      const x=p.between(-.12,.12),u=p.between(-.48,.48),h=p.between(.5,.95)-Math.abs(u)*.3;
      p.curve(x,0,u*.35,h*1.05,u,h*.82,p.shade([118,142,84],p.between(.75,1.2)),.006);
    }
    for(let j=0;j<18;j++){
      const x=p.between(-.1,.1),u=p.between(-.36,.36),h=p.between(.7,.98)-Math.abs(u)*.2;
      p.curve(x,0,u*.4,h*.9,u,h,'rgb(150,150,104)',.004);
      p.leaf(u,h-.02,u+u*.12,h+.1,.022,p.shade([214,186,140],p.between(.9,1.08)));
    }
  }
};
