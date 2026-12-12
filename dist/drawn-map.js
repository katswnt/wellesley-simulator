import {pendletonQuadWays} from './pendleton-front-site.js';
import {publicShoreWays,tupeloTrail} from './landscape-sites.js';
import {roadOutline} from './road-widths.js';
import {quadResidenceWalks} from './quad-plan.js';
import {butlerShoreline} from './butler-waterfront.js';
import {coarseGrid} from './height-grid.js';

// The campus atlas is drawn from the map database: no photograph or tile.
// One sheet covers geo.atlasBounds, with north up and x east, z south in metres.
const sheet={paper:'#f8f5e9',ground:'#f1ecd6',campus:'#ece9cf',lawn:'#d5e0b4',field:'#c6d8a4',woods:'#b4cca0',
  water:'#b9d2e4',shore:'#0f3d8c',contour:'#a64a31',road:'#fffdf4',kerb:'#b9b39c',walk:'#fffaf0',roof:'#0f3d8c',ink:'#0f3d8c'};
const trails=new Set(['path','footway','steps','track']);

// Interpolate contour crossings cell by cell. target is a canvas context or a Path2D.
export function traceContours(target,dem,interval=5) {
  const {cols,rows,step,heights}=dem;
  for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
    const k=j*cols+i,values=[heights[k],heights[k+1],heights[k+cols+1],heights[k+cols]];
    const x=dem.x+i*step,z=dem.z+j*step,corners=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
    for(let level=interval*Math.ceil(Math.min(...values)/interval);level<=Math.max(...values);level+=interval){
      let open=false;
      for(let a=0;a<4;a++){
        const b=(a+1)%4;
        if((values[a]>level)===(values[b]>level))continue;
        const t=(level-values[a])/(values[b]-values[a]);
        const cx=corners[a][0]+t*(corners[b][0]-corners[a][0]),cz=corners[a][1]+t*(corners[b][1]-corners[a][1]);
        if(open)target.lineTo(cx,cz);else target.moveTo(cx,cz);
        open=!open;
      }
    }
  }
}

export function atlasFrame(geo) {
  const [west,north,east,south]=geo.bounds,half=(south-north)*.75,mid=(west+east)/2;
  const [left,top,right,bottom]=geo.atlasBounds??[mid-half,north,mid+half,south];
  return {left,top,width:right-left,height:bottom-top};
}

export function paintAtlas(canvas,geo,pixels=3000) {
  const g=canvas.getContext('2d');
  if(!g)return false;
  const {left,top,width,height}=atlasFrame(geo),k=pixels/width;
  const [west,north,east,south]=geo.bounds;
  canvas.width=pixels;canvas.height=Math.round(height*k);
  g.setTransform(1,0,0,1,0,0);g.fillStyle=sheet.paper;g.fillRect(0,0,canvas.width,canvas.height);
  g.setTransform(k,0,0,k,-left*k,-top*k);g.lineJoin=g.lineCap='round';
  const ring=points=>{points.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.closePath();};
  const fill=(features,color)=>{
    g.fillStyle=color;
    for(const f of features){g.beginPath();ring(f.poly);for(const hole of f.holes??[])ring(hole);g.fill('evenodd');}
  };
  g.save();g.beginPath();g.rect(west,north,east-west,south-north);g.clip();
  g.fillStyle=sheet.ground;g.fillRect(west,north,east-west,south-north);
  if(geo.campus?.length)fill([{poly:geo.campus}],sheet.campus);
  const field=f=>f.kind==='pitch'||f.kind==='recreation_ground';
  fill(geo.woods??[],sheet.woods);
  fill((geo.greens??[]).filter(f=>!field(f)),sheet.lawn);fill((geo.greens??[]).filter(field),sheet.field);
  // The sheet shows the whole map, so it reads the survey every 6 m: 2 m relief is noise at this scale.
  const dem=coarseGrid(geo.dem,6);
  if(dem){
    // Relief: one texel per cell, lit from the north-west and smoothed as it is scaled up.
    const {cols,rows,step,heights}=dem,relief=canvas.ownerDocument?.createElement('canvas');
    const pen=relief?.getContext('2d');
    if(pen){
      relief.width=cols-1;relief.height=rows-1;
      const shade=pen.createImageData(cols-1,rows-1);
      for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
        const n=j*cols+i,rise=(heights[n+1]-heights[n]+heights[n+cols]-heights[n])/step;
        const lit=Math.max(-1,Math.min(1,rise*2.4));
        shade.data.set(lit>0?[255,253,240,lit*107]:[52,62,84,-lit*66],(j*(cols-1)+i)*4);
      }
      pen.putImageData(shade,0,0);
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
      g.drawImage(relief,dem.x,dem.z,(cols-1)*step,(rows-1)*step);
    }
    g.beginPath();traceContours(g,dem);
    g.strokeStyle=sheet.contour;g.globalAlpha=.3;g.lineWidth=.75;g.stroke();g.globalAlpha=1;
  }
  const water=(geo.water??[]).map(b=>({...b,poly:butlerShoreline(b)}));
  fill(water,sheet.water);
  g.strokeStyle=sheet.shore;g.globalAlpha=.55;g.lineWidth=1.3;
  for(const w of water){g.beginPath();ring(w.poly);g.stroke();}
  g.globalAlpha=1;
  const line=p=>{g.beginPath();p.points.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.stroke();};
  const visible=pendletonQuadWays((geo.paths??[])).flatMap(publicShoreWays);
  const roads=visible.filter(p=>!trails.has(p.kind)),walks=[...visible.filter(p=>trails.has(p.kind)),tupeloTrail,...quadResidenceWalks];
  const profiles=roads.map(roadOutline);
  for(const border of [true,false]){
    g.fillStyle=g.strokeStyle=border?sheet.kerb:sheet.road;
    roads.forEach((p,i)=>{
      if(!profiles[i]){g.lineWidth=Math.max(3,p.width||3)+(border?2.2:0);line(p);return;}
      g.beginPath();ring(profiles[i]);
      if(border){g.lineWidth=2.2;g.stroke();}else g.fill();
    });
  }
  g.strokeStyle=sheet.kerb;for(const p of walks){g.lineWidth=2.9;line(p);}
  g.strokeStyle=sheet.walk;for(const p of walks){g.lineWidth=1.7;line(p);}
  fill(geo.buildings??[],sheet.roof);
  g.restore();
  // Neatline and a hairline margin, as on a printed sheet.
  g.strokeStyle=sheet.ink;g.lineWidth=2.2;g.strokeRect(west,north,east-west,south-north);
  g.lineWidth=.7;g.strokeRect(west-7,north-7,east-west+14,south-north+14);
  // Name the larger waters in the serif italic of the page.
  g.fillStyle=sheet.ink;g.textAlign='center';g.textBaseline='middle';
  for(const w of water){
    if(!w.name)continue;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(const [x,z] of w.poly){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    const span=Math.min(x1-x0,z1-z0);
    if(span<90)continue;
    g.font='italic '+Math.round(Math.min(46,span*.09))+'px Baskervville,Georgia,serif';
    g.fillText(w.name,(x0+x1)/2,(z0+z1)/2);
  }
  return true;
}
