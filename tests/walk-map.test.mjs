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
// stack. The first mapped polygon of a frame is filled in map metres, so its
// transform is the frame's map-to-screen matrix.
function mapBrowser(t) {
  const images=[],draws=[],labels=[],fills=[],marks=[],sculptures=[],basin=[],frame={map:null};
  const matrix=new Matrix3(),stack=[];
  const point=(x,y)=>new Vector2(x,y).applyMatrix3(matrix);
  const ctx=new Proxy({
    globalAlpha:1,
    setTransform(a,b,c,d,e,f){matrix.set(a,c,e,b,d,f,0,0,1);},
    translate(x,y){matrix.multiply(new Matrix3().makeTranslation(x,y));},
    rotate(a){matrix.multiply(new Matrix3().makeRotation(a));},
    scale(x,y){matrix.multiply(new Matrix3().makeScale(x,y));},
    save(){stack.push([matrix.clone(),this.globalAlpha,this.fillStyle]);},
    restore(){const [m,a,c]=stack.pop();matrix.copy(m);this.globalAlpha=a;this.fillStyle=c;},
    drawImage(image){if(image instanceof ImageStub)draws.push(image);},
    arc(x,y){marks.push(point(x,y));},
    moveTo(x,y){if(this.fillStyle==='#284a49'&&x===0&&y===-5.4)sculptures.push(point(0,0));},
    fillText(label,x,y){labels.push({label,point:point(x,y)});},
    fill(path){
      if(path instanceof Path2D){frame.map??=matrix.clone();fills.push({shape:true,color:this.fillStyle});}
      if(path?.fountain)basin.push('fill');
    },
    stroke(path){if(path?.fountain)basin.push('outline');},
    fillRect(x,y,w,h){fills.push({color:this.fillStyle,alpha:this.globalAlpha,x,y,w,h});},
    measureText(label){return {width:label.length*7};}
  },{get:(target,key)=>key in target?target[key]:(()=>{})});
  class Element extends EventTarget {
    style={};dataset={};clientWidth=1000;clientHeight=660;
    append(){} replaceChildren(){} remove(){} setAttribute(){} getContext(){return ctx;}
  }
  // Any image the walking map asked for would be recorded here.
  class ImageStub extends EventTarget {
    set src(url){this.url=url;images.push(this);}
    get src(){return this.url;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  doc.getElementById=()=>null;
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  class RecordedPath{
    moveTo(x,z){this.fountain??=x===longfellowBasinOutline[0][0]&&z===longfellowBasinOutline[0][1];}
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
  const render=()=>{draws.length=labels.length=fills.length=marks.length=sculptures.length=basin.length=0;frame.map=null;world.render();};
  return {game,world,images,draws,labels,fills,marks,sculptures,basin,frame,render};
}

const tower=geo.landmarks.find(p=>p.id==='galen-stone-tower');

test('Longfellow’s pool stops the walker at the coping and is drawn with its rim',t=>{
  const {game,world,basin,labels,render}=mapBrowser(t);
  const {arrival:[x,z],target:[tx,tz]}=exteriorViews['longfellow-fountain'];
  const [cx,cz]=longfellowFountainCenter;
  const startToRim=edgeDistance(longfellowBasinOutline,x,z);
  assert.ok(world.canWalk(x,z));assert.ok(!world.canWalk(cx,cz));
  game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
  render();assert.deepEqual(basin,['fill','outline']);
  assert.ok(labels.some(item=>item.label==='Longfellow Fountain'));
  game.setTouchMove(0,1);
  for(let i=0;i<300;i++){game.update(1/60);assert.ok(!longfellowBasinContains(game.state.x,game.state.z));}
  const stopToRim=edgeDistance(longfellowBasinOutline,game.state.x,game.state.z);
  assert.ok(startToRim>.25&&stopToRim<.15,'walker reaches the visible rim from the mapped approach');
  assert.ok(Math.hypot(game.state.x-x,game.state.z-z)>=startToRim-.15);
  for(const [rx,rz] of longfellowBasinOutline.slice(3,-3)){
    const length=Math.hypot(rx-cx,rz-cz),dx=(rx-cx)/length,dz=(rz-cz)/length;
    assert.ok(!world.canWalk(rx-dx,rz-dz),'water side of the freestanding rim');
    assert.ok(world.canWalk(rx+dx,rz+dz),'lawn side of the freestanding rim');
  }
  game.teleport(-127.125,143.875,0);render();
  assert.ok(!labels.some(item=>item.label==='Longfellow Fountain'),'the public through-route has left the bank');
});

test('the drawn walk registers its tower pin with the atlas after turning',t=>{
  const {game,images,draws,labels,marks,frame,render}=mapBrowser(t);
  game.start(tower);
  const [left,top,right,bottom]=geo.atlasBounds;
  const [u,v]=atlasMarkers[tower.id];
  for(const yaw of [Math.PI,Math.PI+.64]){
    game.teleport(tower.x,tower.z,yaw);render();
    const pin=new Vector2(left+u*(right-left),top+v*(bottom-top)).applyMatrix3(frame.map);
    const label=labels.find(l=>l.label===tower.name);
    assert.ok(label,'Galen Stone Tower appears by its mapped roof');
    assert.ok(Math.abs(pin.x-label.point.x)<.25 && Math.abs(pin.y-label.point.y)<25);
    assert.ok(marks.some(mark=>mark.distanceTo(pin)<.25),'Tower pin matches the atlas and surveyed position');
    const eastward=new Vector2(1,0).applyMatrix3(frame.map).sub(new Vector2(0,0).applyMatrix3(frame.map));
    assert.ok(Math.abs(Math.atan2(eastward.y,eastward.x)-(yaw-Math.PI))<.0001);
  }
  game.pause();game.resume();render();
  assert.equal(images.length,0,'the walking map requests no image');
  assert.equal(draws.length,0,'the walking map draws no image');
});

test('day, dusk and night redraw the same mapped polygons in their own inks',t=>{
  const {game,world,fills,labels,render}=mapBrowser(t);
  game.start(tower);
  const grounds=[],shapes=[];
  for(const light of ['day','dusk','night']){
    world.setTime(light);render();
    const land=fills.find(f=>f.w>=900&&f.h>=600);
    assert.ok(land,'the sheet is filled before the map');grounds.push(land.color);
    shapes.push(fills.filter(f=>f.shape).length);
    assert.ok(fills.some(f=>f.shape),'mapped polygons are filled');
    assert.ok(labels.some(l=>l.label===tower.name));
  }
  assert.equal(new Set(grounds).size,3);
  assert.equal(new Set(shapes).size,1);
  const before=game.state;game.setTouchMove(1,0);game.update(.03);
  assert.ok(Math.hypot(game.state.x-before.x,game.state.z-before.z)>0);
});

test('the drawn map continues to the northern edge of the survey',t=>{
  const {game,fills,render}=mapBrowser(t);
  game.start(tower);render();
  assert.ok(fills.some(f=>f.shape));
  const [west,north,east]=geo.bounds;
  assert.ok(game.teleport((west+east)/2,north+1));render();
  assert.ok(fills.some(f=>f.shape));
});

test('dusk and night place their lamp marks at the shared mapped verges',t=>{
  const {game,world,marks,frame,render}=mapBrowser(t);
  const sites=lanternSites.filter(s=>s[3]===-2||s[4]?.position==='surveyed');
  assert.equal(sites.length,6);
  game.start(tower);
  for(const [wx,wz] of sites){
    game.teleport(wx-5,wz,Math.PI+.41);
    for(const time of ['night','dusk','day']){
      world.setTime(time);render();
      const point=new Vector2(wx,wz).applyMatrix3(frame.map);
      const lamps=marks.filter(m=>m.distanceTo(point)<.01);
      assert.equal(lamps.length,time==='day'?0:3);
    }
  }
});

test('the outdoor gallery marks every published sculpture with its mapped coordinate after a turn',t=>{
  const {game,sculptures,frame,render}=mapBrowser(t);
  game.start(tower);
  for(const work of campusSculptures){
    game.teleport(...work.arrival,Math.PI-.67);render();
    const point=new Vector2(work.x,work.z).applyMatrix3(frame.map);
    assert.ok(sculptures.some(p=>p.distanceTo(point)<.01),work.name);
  }
});
