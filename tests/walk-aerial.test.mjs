import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix3,Vector2} from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {atlasMarkers} from '../dist/atlas-markers.js';
import {lanternSites} from '../dist/lantern-sites.js';
import {campusSculptures} from '../dist/sculpture-sites.js';
import {createMapGame} from '../dist/walk-map.js';
import {longfellowBasinContains,longfellowBasinOutline,longfellowFountainCenter} from '../dist/longfellow-basin.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {edgeDistance} from '../dist/landscape-kit.js';

// Record canvas operations in screen coordinates, including the canvas transform
// stack. The reference pin positions come from the independently generated atlas.
function mapBrowser(t,atlasState) {
  const images=[],draws=[],labels=[],fills=[],marks=[],sculptures=[],basin=[];
  const matrix=new Matrix3(),stack=[];
  const point=(x,y)=>new Vector2(x,y).applyMatrix3(matrix);
  const ctx=new Proxy({
    globalAlpha:1,filter:'none',
    setTransform(a,b,c,d,e,f){matrix.set(a,c,e,b,d,f,0,0,1);},
    translate(x,y){matrix.multiply(new Matrix3().makeTranslation(x,y));},
    rotate(a){matrix.multiply(new Matrix3().makeRotation(a));},
    scale(x,y){matrix.multiply(new Matrix3().makeScale(x,y));},
    save(){stack.push([matrix.clone(),this.globalAlpha,this.filter,this.fillStyle]);},
    restore(){const [m,a,f,c]=stack.pop();matrix.copy(m);this.globalAlpha=a;this.filter=f;this.fillStyle=c;},
    drawImage(image,x,y,w,h){if(!(image instanceof ImageStub))return;draws.push({image,x,y,w,h,matrix:matrix.clone(),alpha:this.globalAlpha,filter:this.filter});},
    arc(x,y){marks.push(point(x,y));},
    moveTo(x,y){if(this.fillStyle==='#284a49'&&x===0&&y===-5.4)sculptures.push(point(0,0));},
    fillText(label,x,y){labels.push({label,point:point(x,y)});},
    fill(path){
      if(path instanceof Path2D)fills.push({shape:true});
      if(path?.fountain)basin.push({op:'fill',aerials:draws.length});
    },
    stroke(path){if(path?.fountain)basin.push({op:'outline',aerials:draws.length});},
    fillRect(x,y,w,h){fills.push({color:this.fillStyle,alpha:this.globalAlpha,x,y,w,h,drawIndex:draws.length});},
    measureText(label){return {width:label.length*7};}
  },{get:(target,key)=>key in target?target[key]:(()=>{})});
  class Element extends EventTarget {
    style={};dataset={};clientWidth=1000;clientHeight=660;
    append(){} replaceChildren(){} remove(){} setAttribute(){} getContext(){return ctx;}
  }
  class ImageStub extends EventTarget {
    naturalWidth=0;naturalHeight=0;complete=false;
    get src(){return this.url;}
    getAttribute(key){return key==='src'?this.url:null;}
    set src(url){this.url=url;if(url)images.push(this);}
    finish(type){
      this.complete=true;
      if(type==='load'){
        const atlas=this.url.includes('campus-aerial.');
        this.naturalWidth=atlas?2400:1536;this.naturalHeight=atlas?1600:1420;
      }
      this.dispatchEvent(new Event(type));this['on'+type]?.();
    }
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  if(atlasState){
    const atlas=new ImageStub();atlas.src='./assets/campus-aerial.webp';
    if(atlasState==='loaded')atlas.finish('load');
    doc.getElementById=id=>id==='mapArt'?atlas:null;
  }
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  class RecordedPath{
    moveTo(x,z){this.fountain=x===longfellowBasinOutline[0][0]&&z===longfellowBasinOutline[0][1];}
    lineTo(){}
    closePath(){}
  }
  const globals={document:doc,window:win,Path2D:RecordedPath,Image:ImageStub};
  const originals=Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis,globals);
  t.after(()=>{for(const key of Object.keys(globals)){
    if(originals[key])Object.defineProperty(globalThis,key,originals[key]);else delete globalThis[key];
  }});
  const {world,game}=createMapGame(new Element(),geo);
  t.after(()=>game.dispose());
  const render=()=>{draws.length=labels.length=fills.length=marks.length=sculptures.length=basin.length=0;world.render();};
  return {game,world,images,draws,labels,fills,marks,sculptures,basin,render};
}

const tower=geo.landmarks.find(p=>p.id==='galen-stone-tower');

test('Longfellow’s pool stops the walker at the coping and stays visible over the survey image',t=>{
  const {game,world,images,basin,labels,render}=mapBrowser(t);
  const {arrival:[x,z],target:[tx,tz]}=exteriorViews['longfellow-fountain'];
  const [cx,cz]=longfellowFountainCenter;
  const startToRim=edgeDistance(longfellowBasinOutline,x,z);
  assert.ok(world.canWalk(x,z));assert.ok(!world.canWalk(cx,cz));
  game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
  render();assert.deepEqual(basin,[{op:'fill',aerials:0},{op:'outline',aerials:0}]);
  images[0].finish('load');render();assert.deepEqual(basin,[{op:'outline',aerials:1}]);
  assert.ok(labels.some(item=>item.label==='Longfellow Fountain'));
  game.setTouchMove(0,1);
  for(let i=0;i<300;i++){game.update(1/60);assert.ok(!longfellowBasinContains(game.state.x,game.state.z));}
  const stopToRim=edgeDistance(longfellowBasinOutline,game.state.x,game.state.z);
  assert.ok(startToRim>.25&&stopToRim<.15,'walker reaches the visible rim from the photographed approach');
  assert.ok(Math.hypot(game.state.x-x,game.state.z-z)>=startToRim-.15);
  for(const [rx,rz] of longfellowBasinOutline.slice(3,-3)){
    const length=Math.hypot(rx-cx,rz-cz),dx=(rx-cx)/length,dz=(rz-cz)/length;
    assert.ok(!world.canWalk(rx-dx,rz-dz),'water side of the freestanding rim');
    assert.ok(world.canWalk(rx+dx,rz+dz),'lawn side of the freestanding rim');
  }
  game.teleport(-127.125,143.875,0);render();
  assert.ok(!labels.some(item=>item.label==='Longfellow Fountain'),'the public through-route has left the bank');
});

for(const atlasState of [null,'loading','loaded']){
  const situation=atlasState?`with the atlas already ${atlasState}`:'without a preceding atlas visit';
  test(`the aerial walk registers its tower pin after turning ${situation}`,t=>{
    const {game,images,draws,labels,marks,render}=mapBrowser(t,atlasState);
    render();assert.equal(images.length,atlasState?1:0);
    game.start(tower);render();assert.equal(images.length,1);
    assert.ok(images[0].url.endsWith(atlasState?'assets/campus-aerial.webp':'assets/campus-aerial.avif'));
    if(atlasState!=='loaded'){
      assert.equal(draws.length,0);
      images[0].finish('load');
    }
    const [left,top,right,bottom]=geo.atlasBounds;
    const [u,v]=atlasMarkers[tower.id];
    for(const yaw of [Math.PI,Math.PI+.64]){
      game.teleport(tower.x,tower.z,yaw);render();
      assert.equal(draws.length,1);const draw=draws[0];
      assert.equal(draw.image,images[0]);
      assert.deepEqual([draw.x,draw.y,draw.w,draw.h],[left,top,right-left,bottom-top]);
      const pin=new Vector2(draw.x+u*draw.w,draw.y+v*draw.h).applyMatrix3(draw.matrix);
      const label=labels.find(l=>l.label===tower.name);
      assert.ok(label,'Galen Stone Tower appears by its mapped roof');
      assert.ok(Math.abs(pin.x-label.point.x)<.25 && Math.abs(pin.y-label.point.y)<25);
      assert.ok(marks.some(mark=>mark.distanceTo(pin)<.25),'Tower pin matches the photographed and surveyed position');
      const eastward=new Vector2(1,0).applyMatrix3(draw.matrix).sub(new Vector2(0,0).applyMatrix3(draw.matrix));
      assert.ok(Math.abs(Math.atan2(eastward.y,eastward.x)-(yaw-Math.PI))<.0001);
    }
    game.pause();game.resume();render();assert.equal(images.length,1);
  });
}

test('dusk and night tint the same registered aerial beneath readable labels',t=>{
  const {game,world,images,draws,fills,labels,render}=mapBrowser(t);
  game.start(tower);images[0].finish('load');
  const grades=[];
  for(const light of ['day','dusk','night']){
    world.setTime(light);render();assert.equal(draws.length,1);
    const veils=fills.filter(f=>f.drawIndex===1 && f.w>=900 && f.h>=600);
    if(light==='day')assert.equal(veils.length,0);
    else {assert.ok(veils.length);grades.push([veils[0].color,veils[0].alpha]);}
    assert.ok(labels.some(l=>l.label===tower.name));
  }
  assert.notDeepEqual(grades[0],grades[1]);
});

test('a missing aerial image leaves the outdoor map usable',t=>{
  const {game,world,images,draws,labels,fills,render}=mapBrowser(t);
  game.start(tower);images[0].finish('error');
  assert.ok(images[0].url.endsWith('campus-aerial.webp'));images[0].finish('error');
  for(const light of ['day','dusk','night']){
    world.setTime(light);render();assert.equal(draws.length,0);
    assert.ok(fills.some(f=>f.shape),'Fallback includes mapped polygons');
    assert.ok(labels.some(l=>l.label===tower.name));
  }
  const before=game.state;game.setTouchMove(1,0);game.update(.03);
  assert.ok(Math.hypot(game.state.x-before.x,game.state.z-before.z)>0);
});

test('the vector map supplies the land beyond the northern edge of the photograph',t=>{
  const {game,images,draws,fills,render}=mapBrowser(t);
  game.start(tower);images[0].finish('load');render();
  assert.equal(draws.length,1);assert.equal(fills.some(f=>f.shape),false);
  const [west,north,east]=geo.bounds;
  assert.ok(game.teleport((west+east)/2,north+1));render();
  assert.equal(draws.length,1);assert.ok(fills.some(f=>f.shape));
});

test('an aerial download completing after disposal cannot repaint the closed walk',t=>{
  const {game,images,draws,render}=mapBrowser(t);
  game.start(tower);render();assert.equal(images.length,1);
  game.dispose();images[0].finish('load');render();assert.equal(draws.length,0);
});

test('dusk and night place their lamp marks at the shared mapped verges',t=>{
  const {game,world,images,marks,draws,render}=mapBrowser(t);
  const sites=lanternSites.filter(s=>s[3]===-2||s[4]?.position==='surveyed');
  assert.equal(sites.length,6);
  game.start(tower);images[0].finish('load');
  for(const [wx,wz] of sites){
    game.teleport(wx-5,wz,Math.PI+.41);
    for(const time of ['night','dusk','day']){
      world.setTime(time);render();
      const point=new Vector2(wx,wz).applyMatrix3(draws[0].matrix);
      const lamps=marks.filter(m=>m.distanceTo(point)<.01);
      assert.equal(lamps.length,time==='day'?0:3);
    }
  }
});

test('the outdoor gallery marks every published sculpture with its mapped coordinate after a turn',t=>{
  const {game,images,draws,sculptures,render}=mapBrowser(t);
  game.start(tower);images[0].finish('load');
  for(const work of campusSculptures){
    game.teleport(...work.arrival,Math.PI-.67);render();
    const point=new Vector2(work.x,work.z).applyMatrix3(draws[0].matrix);
    assert.ok(sculptures.some(p=>p.distanceTo(point)<.01),work.name);
  }
});
