import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blossomAt,dayOf,foliageAt,groundSeason,plantingSeason,seasonChoice,seasonChoices,seasonLook,seasonNames,seasonOf,yearProgress} from '../dist/season.js';
import {createCampusClock,readObservation,windSway} from '../dist/campus-time.js';
import {seasonalFoliage,treeAppearance} from '../dist/survey-trees.js';
import {evergreenAt,evergreenMask} from '../dist/evergreen-mask.js';
import {limitTreeInstances} from '../dist/tree-instance-culling.js';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain,iceMargin} from '../dist/terrain.js';
import {groundTint,tintTurf,turfTint} from '../dist/season-tint.js';
import {addLakesidePlanting} from '../dist/lakeside-scenery.js';
import {addGolfCourse} from '../dist/golf-course-3d.js';
import {createUnderwater} from '../dist/underwater.js';
import {addBotanicPlanting,herbaceousTiles} from '../dist/botanic-planting.js';

const near=(value,expected,slack)=>assert.ok(Math.abs(value-expected)<=slack,value+' is not within '+slack+' of '+expected);
const progressOn=(month,day)=>(dayOf(month,day)-.5)/365;
const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));

test('the season changes at midnight in Wellesley on the first of March, June, September and December',()=>{
  // Eastern time is five hours behind Greenwich in winter and four in summer.
  assert.equal(seasonOf(new Date('2027-03-01T04:59:00Z')),'winter');
  assert.equal(seasonOf(new Date('2027-03-01T05:00:00Z')),'spring');
  assert.equal(seasonOf(new Date('2026-06-01T03:59:00Z')),'spring');
  assert.equal(seasonOf(new Date('2026-06-01T04:00:00Z')),'summer');
  assert.equal(seasonOf(new Date('2026-09-01T03:59:00Z')),'summer');
  assert.equal(seasonOf(new Date('2026-09-01T04:00:00Z')),'autumn');
  assert.equal(seasonOf(new Date('2026-12-01T04:59:00Z')),'autumn');
  assert.equal(seasonOf(new Date('2026-12-01T05:00:00Z')),'winter');
  assert.equal(seasonOf(new Date('2028-02-29T12:00:00Z')),'winter');
  assert.deepEqual(seasonNames,['spring','summer','autumn','winter']);
});

test('the year runs from 0 on new year\'s morning in Wellesley to 1 at its end',()=>{
  assert.equal(yearProgress(new Date('2026-01-01T05:00:00Z')),0);
  near(yearProgress(new Date('2027-01-01T04:59:00Z')),1,.00001);
  near(yearProgress(new Date('2026-07-02T16:00:00Z')),.5,.001);
  // A leap year is still one year long.
  near(yearProgress(new Date('2029-01-01T04:59:00Z')),1,.00001);
  let last=-1;
  for(let day=0;day<365;day++){
    const progress=yearProgress(new Date(Date.UTC(2026,0,1,12)+day*86400000));
    assert.ok(progress>last&&progress<1);last=progress;
  }
});

test('a season= link and the season menu name a season, and anything else means today',()=>{
  assert.deepEqual(seasonChoices,['today','spring','summer','autumn','winter']);
  for(const name of seasonNames)assert.equal(seasonChoice(name),name);
  assert.equal(seasonChoice('Autumn'),'autumn');
  assert.equal(seasonChoice(' fall '),'autumn');
  for(const other of [null,undefined,'','monsoon','today','<script>'])assert.equal(seasonChoice(other),'today');
  const december=new Date('2026-12-03T17:00:00Z');
  assert.deepEqual(seasonLook('today',december),{season:'winter',progress:yearProgress(december)});
  assert.deepEqual(seasonLook('nonsense',december),seasonLook('today',december));
  // A chosen season is shown on a day inside it, whatever the date.
  for(const [name,first,last] of [['spring',[3,1],[5,31]],['summer',[6,1],[8,31]],['autumn',[9,1],[11,30]]]){
    const look=seasonLook(name,december);
    assert.equal(look.season,name);
    assert.ok(look.progress>progressOn(...first)&&look.progress<progressOn(...last),name);
  }
  assert.ok(seasonLook('winter',december).progress<progressOn(2,28));
  // The menu in the page offers exactly these choices, with a label of its own.
  const page=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
  const menu=page.match(/<label for="season">Season<select id="season">(.*?)<\/select><\/label>/)?.[1]??'';
  assert.deepEqual([...menu.matchAll(/value="([a-z]+)"/g)].map(m=>m[1]),[...seasonChoices]);
});

test('the campus clock passes the chosen season to the world on every tick',()=>{
  const calls=[],world={setTime:(phase,conditions)=>calls.push(conditions)};
  const stub=value=>({value,textContent:'',title:''});
  globalThis.localStorage={getItem:()=>null,setItem(){}};
  const choice=stub('today');
  const clock=createCampusClock({world:()=>world,mode:stub('day'),clockLabel:stub(''),weatherLabel:stub(''),weatherChoice:stub('clear'),seasonChoice:choice,active:()=>true});
  clock.tick(true);
  assert.ok(seasonNames.includes(calls.at(-1).season));
  assert.ok(calls.at(-1).yearProgress>=0&&calls.at(-1).yearProgress<1);
  choice.value='autumn';choice.onchange();
  assert.equal(calls.at(-1).season,'autumn');
  assert.equal(calls.at(-1).yearProgress,seasonLook('autumn').progress);
  assert.deepEqual(clock.season(),{season:'autumn',yearProgress:seasonLook('autumn').progress});
  // The moon goes with it: a direction on the map's axes and its lit share.
  const {moon}=calls.at(-1);
  near(Math.hypot(...moon.direction),1,1e-9);assert.ok(moon.fraction>=0&&moon.fraction<=1);
  delete globalThis.localStorage;
});

test('leaves open in late April, peak in mid-October and are down by mid-November',()=>{
  assert.equal(foliageAt(progressOn(4,10)).leaf,0);
  const opening=foliageAt(progressOn(4,28));
  assert.ok(opening.leaf>.3&&opening.leaf<.7);assert.equal(opening.fresh,1);
  assert.deepEqual(foliageAt(progressOn(7,16)),{leaf:1,fresh:0,turn:0});
  assert.equal(foliageAt(progressOn(9,15)).turn,0);
  const peak=foliageAt(progressOn(10,17));
  assert.ok(peak.turn>.97&&peak.leaf===1);
  assert.equal(foliageAt(progressOn(11,16)).leaf,0);
  assert.equal(foliageAt(progressOn(1,24)).leaf,0);
  // A late tree lags an early one, and a tree that holds its dead leaves is never quite bare.
  assert.ok(foliageAt(progressOn(11,1),{autumn:8}).leaf>foliageAt(progressOn(11,1),{autumn:-8}).leaf);
  assert.equal(foliageAt(progressOn(1,24),{holds:.2}).leaf,.2);
  // The change is gradual: no day of the year moves a crown by more than a tenth.
  let before=foliageAt(0);
  for(let day=1;day<=365;day++){
    const now=foliageAt((day-.5)/365);
    assert.ok(Math.abs(now.leaf-before.leaf)<.1&&Math.abs(now.turn-before.turn)<.1,'day '+day);before=now;
  }
});

test('foliage is green in summer, takes its genus\'s colour in autumn and is bare in winter',()=>{
  const autumn=progressOn(10,24),summer=progressOn(7,16),winter=progressOn(1,24);
  const turned=(taxon,lobe=0)=>channels(seasonalFoliage(treeAppearance(taxon),autumn,.4,lobe).color);
  for(const taxon of ['Acer rubrum','Acer saccharum','Quercus alba','Ginkgo biloba','Betula papyrifera','Fagus grandifolia']){
    const [r,g,b]=channels(seasonalFoliage(treeAppearance(taxon),summer,.4).color);
    assert.ok(g>r&&g>b,taxon+' is green in summer');
    assert.equal(seasonalFoliage(treeAppearance(taxon),summer,.4).leaf,1);
  }
  // Maples go red and orange: red well above green, and little blue.
  for(let lobe=0;lobe<5;lobe++){const [r,g,b]=turned('Acer rubrum',lobe);assert.ok(r>180&&r-g>60&&b<80);}
  // Oaks go russet: a darker red-brown than a maple.
  {const [r,g,b]=turned('Quercus alba');assert.ok(r>g&&g>b&&r<180&&r-g>40);}
  // Ginkgo and birch go clear yellow: red and green both high, close together.
  for(const taxon of ['Ginkgo biloba','Betula papyrifera']){const [r,g,b]=turned(taxon);assert.ok(r>200&&g>165&&r-g<50&&b<100,taxon);}
  // Beech goes bronze, between the two.
  {const [r,g,b]=turned('Fagus grandifolia');assert.ok(r>160&&r<200&&g>100&&g<150&&b<80);}
  // Deciduous trees are bare in winter, though a beech keeps some of its leaves.
  for(const taxon of ['Acer rubrum','Ginkgo biloba','Betula papyrifera','Metasequoia glyptostroboides','Malus hupehensis'])
    assert.equal(seasonalFoliage(treeAppearance(taxon),winter,.4).leaf,0,taxon);
  const beech=seasonalFoliage(treeAppearance('Fagus grandifolia'),winter,.4).leaf;
  assert.ok(beech>.1&&beech<.4);
  // New leaves in spring are a lighter green than summer's.
  const sum=hex=>channels(hex).reduce((a,b)=>a+b);
  const maple=treeAppearance('Acer saccharum');
  assert.ok(sum(seasonalFoliage(maple,progressOn(5,10),.4).color)>sum(seasonalFoliage(maple,summer,.4).color));
});

test('evergreens stay in leaf and green all year, by taxon or by the land cover',()=>{
  for(const appearance of [treeAppearance('Pinus strobus'),treeAppearance('Tsuga canadensis'),treeAppearance('',.5,true),treeAppearance('',.9,true)]){
    assert.equal(appearance.evergreen,true);
    for(let month=1;month<=12;month++){
      const {color,leaf}=seasonalFoliage(appearance,progressOn(month,15),.3);
      const [r,g,b]=channels(color);
      assert.equal(leaf,1);assert.ok(g>r&&g>b,'green in month '+month);
    }
  }
  // An untagged tree outside evergreen canopy is a broadleaf, and a named broadleaf stays one inside it.
  assert.ok(!treeAppearance('',.9,false).evergreen);
  assert.ok(!treeAppearance('Quercus rubra',.8,true).evergreen);
  assert.equal(treeAppearance('',.5,true).form,'spire');
  assert.equal(treeAppearance('',.9,true).form,'pine');
});

test('untagged broadleaves turn a plausible mix of colours, not one',()=>{
  const plain=treeAppearance('',.9),seen=new Set();
  for(let i=0;i<200;i++){
    const {color,leaf}=seasonalFoliage(plain,progressOn(10,20),(i*.6180339887)%1);
    const [r,g,b]=channels(color);
    assert.ok(leaf>0&&b<r,'a warm colour');
    seen.add(r-g>70?'red':r-g>35?'russet':'yellow');
  }
  assert.deepEqual([...seen].sort(),['red','russet','yellow']);
});

test('cherries, crabapples and magnolias flower in their weeks and at no other time',()=>{
  const window=[dayOf(4,17),dayOf(5,7)];
  assert.equal(blossomAt(progressOn(4,10),window),0);
  assert.equal(blossomAt(progressOn(4,28),window),1);
  assert.equal(blossomAt(progressOn(5,12),window),0);
  for(const taxon of ['Prunus serrulata','Malus hupehensis','Malus Hopa','Magnolia stellata']){
    const tree=treeAppearance(taxon),[r,g,b]=channels(seasonalFoliage(tree,progressOn(4,30),.4).color);
    assert.ok(tree.blossom,taxon);
    assert.ok(r>200&&b>g-40&&b>150,taxon+' is pink or white on 30 April');
    assert.ok(seasonalFoliage(tree,progressOn(4,30),.4).leaf>.5,'a tree in flower is not bare');
    const [sr,sg,sb]=channels(seasonalFoliage(tree,progressOn(7,16),.4).color);
    assert.ok(sg>sr&&sg>sb,taxon+' is green in July');
  }
  // The early Okame cherry has finished before the others begin.
  const okame=treeAppearance("Prunus x incamp 'Okame'");
  assert.ok(blossomAt(progressOn(4,6),okame.blossom.days)>.9);
  assert.equal(blossomAt(progressOn(4,24),okame.blossom.days),0);
  assert.equal(treeAppearance('Quercus alba').blossom,undefined);
});

test('the evergreen mask answers by position and is a few kilobytes of bits',()=>{
  const {west,north,cell,columns,rows,bits}=evergreenMask;
  assert.deepEqual([west,north,west+columns*cell,north+rows*cell],[-1020,-510,930,1200]);
  assert.equal(atob(bits).length,Math.ceil(columns*rows/8));
  assert.ok(bits.length<8000);
  let evergreen=0;
  for(let row=0;row<rows;row++)for(let column=0;column<columns;column++)
    if(evergreenAt(west+(column+.5)*cell,north+(row+.5)*cell))evergreen++;
  // About a fifth of the map is mapped as evergreen canopy: neither none of it nor most of it.
  assert.ok(evergreen>columns*rows*.1&&evergreen<columns*rows*.3,String(evergreen));
  // Every point of one square gives the square's answer, and nothing outside the map is evergreen.
  const square=[...Array(columns*rows).keys()].find(i=>evergreenAt(west+(i%columns+.5)*cell,north+(Math.floor(i/columns)+.5)*cell));
  const x=west+(square%columns)*cell,z=north+Math.floor(square/columns)*cell;
  assert.ok(evergreenAt(x+.01,z+.01)&&evergreenAt(x+cell-.01,z+cell-.01));
  for(const outside of [[west-1,0],[930,0],[0,north-1],[0,1200],[NaN,0]])assert.equal(evergreenAt(...outside),false);
  // The middle of Lake Waban carries no canopy at all.
  assert.equal(evergreenAt(-420,330),false);
  // The module holds bits only: no coordinates or attributes of the source polygons.
  const source=readFileSync(new URL('../dist/evergreen-mask.js',import.meta.url),'utf8');
  assert.ok(!/OBJECTID|coordinates|TOWN_ID/.test(source));
});

test('trees and grass do not sway for anyone who asks for less motion',()=>{
  assert.equal(windSway(null,true),0);
  assert.equal(windSway({kind:'rain',wind:40},true),0);
  const calm=windSway(null),rain=windSway({kind:'rain'}),windy=windSway({kind:null,wind:30});
  assert.ok(calm>0&&calm<.6,'a calm day is gentle');
  assert.ok(rain>calm&&windy>calm);
  assert.ok(windSway({kind:'rain',wind:200})<=1.8,'a gale is capped');
  // The station's wind comes with the observation the clock already fetches.
  const now=Date.UTC(2026,11,1,12),properties={timestamp:new Date(now-600000).toISOString(),textDescription:'Breezy',windSpeed:{unitCode:'wmoUnit:km_h-1',value:28}};
  assert.equal(readObservation({properties},now).wind,28);
  properties.windSpeed.value=null;
  assert.equal(readObservation({properties},now).wind,null);
  // The shaders move nothing when the strength is 0, and only then.
  const foliage=readFileSync(new URL('../dist/tree-foliage.js',import.meta.url),'utf8');
  const grounds=readFileSync(new URL('../dist/campus-grounds.js',import.meta.url),'utf8');
  assert.match(foliage,/if\(windStrength>0\.\)/);assert.match(grounds,/if\(windStrength>0\.&&tuftTip>0\.\)/);
});

test('the ground greens in spring, bleaches in winter, and the lake ices only in deep winter',()=>{
  assert.deepEqual(groundSeason(progressOn(7,16)).lawn,[1,1,1]);
  assert.deepEqual(groundSeason(progressOn(7,16)).meadow,[1,1,1]);
  const winter=groundSeason(progressOn(1,24)),spring=groundSeason(progressOn(5,15)),autumn=groundSeason(progressOn(10,18));
  assert.ok(winter.lawn[0]>1&&winter.lawn[1]<1,'winter turf is less green');
  assert.ok(winter.meadow[0]>winter.lawn[0],'unmown grass bleaches further than a lawn');
  assert.ok(spring.lawn[1]>1&&spring.lawn[0]<1,'spring turf is greener');
  assert.ok(autumn.meadow[0]>autumn.lawn[0],'the meadow turns before the lawn');
  for(const [month,day,iced] of [[12,20,false],[1,2,false],[1,10,true],[2,20,true],[3,5,false],[7,16,false],[11,30,false]])
    assert.equal(groundSeason(progressOn(month,day)).lakeIced,iced,month+'/'+day);
  assert.match(winter.ice,/^#[0-9a-f]{6}$/);
  // No day jumps: the multipliers move by less than 0.02 from one day to the next, the new year included.
  let before=groundSeason(0);
  for(let day=1;day<=366;day++){
    const now=groundSeason(((day-1)%365+.5)/365);
    for(const key of ['lawn','meadow'])now[key].forEach((v,i)=>assert.ok(Math.abs(v-before[key][i])<.02,key+' on day '+day));
    before=now;
  }
});

test('whatever is kept for each tree instance moves with it when instances are culled',()=>{
  const count=6,matrices=new Float32Array(count*16),colors=new Float32Array(count*3);
  const leaf=new Float32Array(count),slots=new Uint32Array(count),broadleaf=Uint8Array.from({length:count},(_,i)=>i%2);
  for(let i=0;i<count;i++){matrices[i*16+12]=i*100;colors[i*3]=i;leaf[i]=i/10;slots[i]=i;}
  const attribute={needsUpdate:false};
  const mesh={instanceMatrix:{array:matrices,count},instanceColor:{array:colors},userData:{perInstance:[{array:leaf,attribute},{array:slots},{array:broadleaf}]}};
  // Only the trees at x = 300, 400 and 500 are near the camera.
  limitTreeInstances(mesh,400,0,150);
  assert.equal(mesh.count,3);assert.ok(attribute.needsUpdate);
  for(let i=0;i<count;i++){
    const tree=matrices[i*16+12]/100;
    assert.equal(colors[i*3],tree);assert.equal(slots[i],tree);near(leaf[i],tree/10,1e-6);
    assert.equal(broadleaf[i],tree%2);
  }
  assert.deepEqual([...slots.slice(0,3)].sort(),[3,4,5]);
});

// The summer lawn in linear light: the meadow's mid tone under the lawn paint.
const summerLawn=new T.Color('#9aad68').toArray().map((v,i)=>v*[1.024,1.072,.904][i]);
const lawnOn=(month,day)=>new T.Color().setRGB(...groundSeason(progressOn(month,day)).lawn.map((v,i)=>v*summerLawn[i]));

test('the winter lawn is dormant and tawny: warm, paler than summer, and neither green nor grey',()=>{
  for(const [month,day] of [[12,3],[12,25],[1,24],[2,20]]){
    const lawn=lawnOn(month,day),hsl=lawn.getHSL({}),summer=lawnOn(7,16).getHSL({});
    // Before any light falls on it the turf is straw: red has caught up with green, and
    // leads it by deep winter. The warm sun and the dusk then carry it to tawny.
    assert.ok(lawn.r>lawn.g*.97&&lawn.g>lawn.b,'red has caught up with green on '+month+'/'+day);
    if(month<3)assert.ok(lawn.r>lawn.g,'red leads on '+month+'/'+day);
    // Straw sits between orange and yellow-green on the colour wheel.
    assert.ok(hsl.h>35/360&&hsl.h<64/360,'hue '+Math.round(hsl.h*360)+' on '+month+'/'+day);
    assert.ok(hsl.s>.22,'not grey: saturation '+hsl.s.toFixed(2));
    assert.ok(hsl.s<summer.s,'quieter than the summer green');
    assert.ok(hsl.l>=summer.l,'not darker than summer: no mud');
  }
  // In summer the lawn is green: green leads.
  const summer=lawnOn(7,16);assert.ok(summer.g>summer.r);
});

test('the terrain takes the season: tints for lawn, meadow and far hills, and ice on the lake in deep winter only',()=>{
  const scene=new T.Scene(),terrain=buildTerrain(scene,geo);
  const hills=scene.getObjectByName('Distant wooded hills'),water=scene.getObjectByName('Lake Waban and campus ponds');
  assert.equal(typeof terrain.setSeason,'function');
  assert.equal(terrain.lakeIced,false);
  const open={specular:water.material.specular.getHex(),shininess:water.material.shininess,color:water.material.color.getHex()};
  // The lawn shader reads the shared tint, so every ground material turns together.
  const land=scene.getObjectByName('Wellesley campus terrain'),shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  land.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.seasonLawn,groundTint.lawn);assert.equal(shader.uniforms.seasonMeadow,groundTint.meadow);
  assert.match(shader.fragmentShader,/mix\(seasonMeadow,seasonLawn,/);
  const lake={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  water.material.onBeforeCompile(lake);
  assert.ok(lake.uniforms.lakeIced&&lake.uniforms.iceSheet&&lake.uniforms.iceTone);
  // The ice does not move: nothing in its part of the shader reads the clock.
  const iceCode=lake.fragmentShader.slice(lake.fragmentShader.indexOf('if(lakeIced>0.)'));
  assert.ok(iceCode.length>100&&!iceCode.includes('lakeTime'),'no animated shimmer on the ice');

  const winter=groundSeason(progressOn(1,24));
  terrain.setSeason(winter);
  assert.equal(terrain.lakeIced,true);assert.equal(lake.uniforms.lakeIced.value,1);
  assert.deepEqual(groundTint.lawn.value.toArray(),winter.lawn);assert.deepEqual(groundTint.meadow.value.toArray(),winter.meadow);
  assert.ok(hills.material.color.r>1&&hills.material.color.g<1,'the far hills go tawny with the meadow');
  assert.ok(water.material.shininess<open.shininess/2,'ice is matte');
  assert.equal(water.material.color.getHex(),open.color,'the thawed margin keeps the water colour');
  // Ice is paler than open water.
  const pale=lake.uniforms.iceTone.value,wet=water.material.color;
  assert.ok(pale.r+pale.g+pale.b>(wet.r+wet.g+wet.b)*1.8);
  // The ice is only painted: the lake is still water to a swimmer or a boat.
  const [x,z]=[-201,535];
  assert.ok(terrain.waterAt(x,z),'still a lake');
  assert.ok(terrain.waterSample(x,z,terrain.groundHeight(x,z)).depth>10,'still deep');

  // Early December, when the site opens today: dormant ground, open water.
  const december=groundSeason(progressOn(12,3));
  terrain.setSeason(december);
  assert.equal(terrain.lakeIced,false);assert.equal(lake.uniforms.lakeIced.value,0);
  assert.ok(groundTint.lawn.value.x>1.1,'the lawn is already dormant');
  assert.equal(water.material.shininess,open.shininess);assert.equal(water.material.specular.getHex(),open.specular);

  terrain.setSeason(groundSeason(progressOn(7,16)));
  assert.deepEqual(groundTint.lawn.value.toArray(),[1,1,1]);assert.deepEqual(hills.material.color.toArray(),[1,1,1]);
  assert.ok(iceMargin.open>=2&&iceMargin.solid>iceMargin.open&&iceMargin.solid<=10,'a thawed margin of a few metres along each shore');
});

test('fairways, greens and tees turn with the lawn while sand, chalk and cloth keep their colours',()=>{
  const scene=new T.Scene(),{mesh}=addGolfCourse(scene,()=>0);
  const shader={uniforms:{},fragmentShader:'#include <color_fragment>'};
  mesh.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.seasonLawn,groundTint.lawn,'the course shares the lawn tint');
  assert.ok(shader.fragmentShader.includes(turfTint));
  assert.match(mesh.material.customProgramCacheKey(),/season-turf/);
  // The rule in turfTint, worked here for the colours the course and courts use.
  const share=hex=>{const c=new T.Color(hex),lead=c.g-Math.max(c.r,c.b);return T.MathUtils.smoothstep(lead,.03,.1);};
  for(const turf of ['#93b25c','#a6bf6a','#9cb964','#b1c97a','#bfd387','#a4bd6c','#7f9852'])assert.equal(share(turf),1,turf+' is turf');
  for(const other of ['#d9c493','#e4d2a6','#efe6cf','#c9503c','#5d4a3a','#fbf3dc','#f4efe0','#b9694c'])assert.equal(share(other),0,other+' is not turf');
  // An earlier shader patch on the same material is kept.
  let called=0;const material=new T.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=()=>{called++;};
  tintTurf(material).onBeforeCompile({uniforms:{},fragmentShader:'#include <color_fragment>'});
  assert.equal(called,1);
});

test('under the ice the surface from below is an even, still roof',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  let iced=false;
  const lakeIceMap={iceSheet:{value:new T.Texture()},iceBounds:{value:new T.Vector4(-100,-100,200,200)}};
  const world={scene,camera,lakeIceMap,waterSample:()=>({surface:10,bed:0}),groundHeight:()=>0,get lakeIced(){return iced;}};
  const view=createUnderwater(world),ceiling=scene.getObjectByName('Water surface from below'),bed=scene.getObjectByName('Lake bed near the diver');
  camera.position.set(0,8,0);
  assert.equal(view.update(1),true);assert.equal(ceiling.material.uniforms.iced.value,0);
  const light=bed.material.uniforms.light.value;
  iced=true;view.update(2);
  assert.equal(ceiling.material.uniforms.iced.value,1);
  assert.ok(bed.material.uniforms.light.value<light,'a little less light comes through the ice');
  // The ripple is switched off by the ice, whatever the clock says.
  assert.equal(ceiling.material.uniforms.iceSheet,lakeIceMap.iceSheet);
  assert.match(ceiling.material.fragmentShader,/localIce\*=iceCoverage\(p\)/);
  assert.match(ceiling.material.fragmentShader,/float ripple=\(1\.-localIce\)\*/);
  iced=false;view.update(3);assert.equal(ceiling.material.uniforms.iced.value,0);
  view.dispose();
});

test('ground tiles built or redrawn later, at any level of detail, share the season of those on screen',()=>{
  const scene=new T.Scene(),terrain=buildTerrain(scene,geo),winter=groundSeason(progressOn(1,24));
  terrain.setSeason(winter);
  const levels=()=>terrain.tiles.map(tile=>tile.level).join(),before=levels();
  // Walking onto the Academic Quad redraws the tiles around the walker in finer detail.
  const camera=new T.PerspectiveCamera();camera.position.set(-70,terrain.groundHeight(-70,-5)+1.7,-5);
  terrain.update(0,camera);
  assert.notEqual(levels(),before,'some tiles were redrawn');
  const materials=new Set(terrain.tiles.map(tile=>tile.mesh.material));
  materials.add(scene.getObjectByName('Founders measured south bank').material);
  assert.ok(materials.size>=2&&materials.size<=3,'the whole ground is drawn with a few shared materials');
  for(const material of materials){
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
    material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.seasonLawn,groundTint.lawn);assert.equal(shader.uniforms.seasonMeadow,groundTint.meadow);
    assert.match(shader.fragmentShader,/diffuseColor\.rgb\*=paintTone\*mix\(seasonMeadow,seasonLawn,/);
  }
  assert.deepEqual(groundTint.lawn.value.toArray(),winter.lawn);
  // The far hills and their apron under the ground's edge are one mesh, tinted with the meadow.
  const hills=scene.getObjectByName('Distant wooded hills');
  assert.ok(hills.material.color.r>1&&hills.material.color.b>1);
  // A second look from far away coarsens tiles again and still changes no tint.
  camera.position.set(5000,400,5000);terrain.update(1,camera);
  assert.deepEqual(groundTint.meadow.value.toArray(),winter.meadow);
  terrain.setSeason(groundSeason(progressOn(7,16)));
  assert.deepEqual(hills.material.color.toArray(),[1,1,1]);
});

test('a crown in full leaf draws no bare twigs: they show only where a patch has lost its leaves',()=>{
  const source=readFileSync(new URL('../dist/tree-foliage.js',import.meta.url),'utf8');
  // Three cases in the leaf shader, in this order: a leaf texel of a patch in leaf is drawn;
  // any other texel of that patch is cut away (sky shows between the leaves, as before the
  // seasons came); only a patch out of leaf draws the twig texture.
  const cases=source.match(/if\(inLeaf\)\{[^}]*\}\s*(?:\/\/[^\n]*\s*)*else if\(leafPatch\)\{twigCover=0\.;diffuseColor\.a=0\.;\}\s*else \{[\s\S]*?twigTexel/);
  assert.ok(cases,'the twig branch is reached only by a patch out of leaf');
  assert.match(source,/bool leafPatch=patchOfLeaves<vLeaf\*1\.02-\.01;\s*bool inLeaf=leafPatch&&leafTexel\.a>=/);
  // In full leaf (leaf = 1) every patch is in leaf: the patch number is below 1 and the bar is 1.01.
  assert.ok(1*1.02-.01>1);
  // In summer every broadleaf instance is in full leaf, so none reaches the twig branch.
  for(const taxon of ['Acer rubrum','Quercus alba','Malus sp.',''])for(const seed of [.1,.5,.9])
    assert.equal(seasonalFoliage(treeAppearance(taxon,.6,false),progressOn(7,16),seed,0).leaf,1,taxon);
  // And in winter every one is bare, so the twigs show.
  for(const taxon of ['Acer rubrum','Malus sp.',''])assert.equal(seasonalFoliage(treeAppearance(taxon,.6,false),progressOn(1,24),.4,0).leaf,0);
});

test('crabapples are pink on the spring day shown, and a crown coming into flower is never khaki',()=>{
  const malus=treeAppearance('Malus sp.',.6,false),rgb=({color})=>channels(color);
  // 28 April, the day the Spring choice shows: every part of every crown is petal pink.
  for(const seed of [.05,.3,.55,.8])for(const lobe of [0,1,2,3]){
    const [r,g,b]=rgb(seasonalFoliage(malus,progressOn(4,28),seed,lobe));
    // From blush white to rose: red leads, and blue stays level with green.
    assert.ok(r>g+10&&b>g-14&&r>205,'pink, not khaki: '+[r,g,b]);
  }
  // While the flowers open, each part is mostly leaf or mostly petal: khaki is red and green
  // level with blue well under both, and no part of any crown is that on any day of the bloom.
  for(let day=dayOf(4,18);day<=dayOf(5,16);day++)for(const seed of [.05,.3,.55,.8])for(const lobe of [0,1,2,3]){
    const [r,g,b]=rgb(seasonalFoliage(malus,(day-.5)/365,seed,lobe));
    const khaki=Math.abs(r-g)<14&&b<g-36&&r>170;
    assert.ok(!khaki,'day '+day+' seed '+seed+' lobe '+lobe+': '+[r,g,b]);
  }
  // By June the crown is green again.
  const [r,g]=rgb(seasonalFoliage(malus,progressOn(6,10),.3,0));assert.ok(g>r);
});

test('daffodils, bed flowers and cattails keep to their months',()=>{
  const on=(month,day)=>plantingSeason(progressOn(month,day));
  // The four days the named seasons show, and today's early December.
  const spring=on(4,28),summer=on(7,16),autumn=on(10,16),winter=on(1,24),december=on(12,3);
  assert.equal(spring.daffodilBloom,1);assert.equal(spring.daffodilLeaves,1);
  for(const other of [summer,autumn,winter,december]){assert.equal(other.daffodilBloom,0);assert.equal(other.daffodilLeaves,0);}
  // Leaves come before the flowers and outlast them.
  assert.ok(on(4,1).daffodilLeaves>.9&&on(4,1).daffodilBloom===0);
  assert.ok(on(5,20).daffodilLeaves===1&&on(5,20).daffodilBloom===0);
  assert.equal(on(6,20).daffodilLeaves,0);
  // Beds: no flowers in early spring, in flower from June to mid-September, dry stalks in winter.
  assert.equal(spring.bedBloom,0);assert.ok(spring.bedDormant<.3);
  assert.equal(summer.bedBloom,1);assert.equal(summer.bedDormant,0);
  assert.ok(on(6,5).bedBloom===1&&on(9,15).bedBloom===1);
  assert.ok(autumn.bedBloom<.02);
  for(const cold of [winter,december,on(2,20),on(3,20)]){assert.equal(cold.bedBloom,0);assert.equal(cold.bedDormant,1);}
  // Cattails: green in summer, brown in autumn and winter and until the new shoots of May.
  assert.equal(summer.reedBrown,0);
  for(const brown of [autumn,winter,december,spring])assert.ok(brown.reedBrown>.9);
  // Nothing jumps from one day to the next.
  let before=plantingSeason(0);
  for(let day=1;day<=366;day++){
    const now=plantingSeason(((day-1)%365+.5)/365);
    for(const key of Object.keys(now)){assert.ok(now[key]>=0&&now[key]<=1);assert.ok(Math.abs(now[key]-before[key])<.2,key+' on day '+day);}
    before=now;
  }
});

test('Daffodil Hill, the cattails and the garden beds take the season from the grounds',()=>{
  const scene=new T.Scene(),flat=()=>0,no=()=>false;
  const lakeside=addLakesidePlanting(scene,geo,flat,no,no,no);
  const blooms=scene.getObjectByName('Weaver Hill daffodils in spring bloom'),leaves=scene.getObjectByName('Weaver Hill daffodil leaves');
  const cattails=scene.getObjectByName('Paintshop Pond cattails');
  // White and yellow stands, each an instanced flower and an instanced pair of leaf blades at the same places.
  assert.ok(blooms.children.length===2&&leaves.children.length===2,'leaves and flowers are separate meshes in their own groups');
  const stands=group=>group.children.reduce((n,mesh)=>n+mesh.count,0);
  assert.ok(stands(blooms)>2000&&stands(leaves)===stands(blooms));
  const shown=(month,day)=>{lakeside.setSeason(progressOn(month,day));return [leaves.visible,blooms.visible];};
  assert.deepEqual(shown(4,28),[true,true]);
  assert.deepEqual(shown(4,1),[true,true],'the flowers are out on the first of April, as the College photographed them');
  assert.deepEqual(shown(3,28),[true,false],'leaves before flowers');
  assert.deepEqual(shown(5,20),[true,false],'leaves after flowers');
  for(const [month,day] of [[7,16],[10,16],[1,24],[12,3]])assert.deepEqual(shown(month,day),[false,false],'no daffodils on '+month+'/'+day);
  // Cattail blades dry to tan through a tint only green takes; the brown seed heads keep theirs.
  const shader={uniforms:{},fragmentShader:'#include <color_fragment>'};
  cattails.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.seasonLawn,lakeside.reedTint);
  const share=hex=>{const c=new T.Color(hex);return T.MathUtils.smoothstep(c.g-Math.max(c.r,c.b),.01,.04);};
  for(const blade of ['#607740','#728649','#82934e','#4e653b'])assert.equal(share(blade),1);
  assert.equal(share('#60402b'),0);
  lakeside.setSeason(progressOn(7,16));assert.deepEqual(lakeside.reedTint.value.toArray(),[1,1,1]);
  lakeside.setSeason(progressOn(1,24));
  const dry=new T.Color('#728649');dry.r*=lakeside.reedTint.value.x;dry.g*=lakeside.reedTint.value.y;dry.b*=lakeside.reedTint.value.z;
  assert.ok(dry.r>dry.g&&dry.g>dry.b,'a winter blade is tan');

  // The beds: herbaceous tiles are marked on every vertex and two numbers drive their year.
  const update=addBotanicPlanting(scene,geo,flat,no,no,no);
  const beds=scene.children.filter(o=>o.name.startsWith('Garden planting'));
  assert.ok(beds.length>3);
  let herbs=0,woody=0;
  for(const bed of beds){
    const herb=bed.geometry.getAttribute('herb'),uv=bed.geometry.getAttribute('uv');
    assert.equal(herb.count,uv.count);
    for(let i=0;i<herb.count;i+=6){
      // The first vertex of each spray is its lower left corner, just inside its tile.
      const tile=Math.floor(uv.getX(i)*4)+4*(3-Math.floor(uv.getY(i)*4));
      assert.equal(herb.getX(i),herbaceousTiles.includes(tile)?1:0,'tile '+tile);
      herb.getX(i)?herbs++:woody++;
    }
  }
  assert.ok(herbs>500&&woody>500);
  const garden={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};
  beds[0].material.onBeforeCompile(garden);
  assert.equal(garden.uniforms.gardenBloom,update.season.bloom);assert.equal(garden.uniforms.gardenDormant,update.season.dormant);
  assert.match(garden.fragmentShader,/petal\*\(1\.-gardenBloom\)\*vHerb/);assert.match(garden.fragmentShader,/gardenDormant\*vHerb/);
  update.setSeason(progressOn(7,16));assert.deepEqual([update.season.bloom.value,update.season.dormant.value],[1,0]);
  update.setSeason(progressOn(1,24));assert.deepEqual([update.season.bloom.value,update.season.dormant.value],[0,1]);
  update.setSeason(progressOn(4,28));assert.equal(update.season.bloom.value,0);
  // The grounds pass the season on to both.
  const grounds=readFileSync(new URL('../dist/campus-grounds.js',import.meta.url),'utf8');
  assert.match(grounds,/updateGardens\.setSeason\?\.\(progress\);\s*lakeside\.setSeason\(progress\);/);
});

test('Daffodil Hill reversibly follows spring bloom without hiding the lakeside reeds',()=>{
  const group=new T.Group(),{setSeason:setBloom}=addLakesidePlanting(group,geo,()=>0,()=>false,()=>false,()=>false);
  const flowers=group.getObjectByName('Weaver Hill daffodils in spring bloom');
  const reeds=group.getObjectByName('Paintshop Pond cattails');
  assert.ok(flowers&&reeds);
  for(const [season,expected] of [['spring',true],['summer',false],['autumn',false],['winter',false],['spring',true]]){
    setBloom(seasonLook(season).progress);
    assert.equal(flowers.visible,expected,season);
    assert.equal(reeds.visible,true);
  }
  setBloom(progressOn(3,20));assert.equal(flowers.visible,false);
  setBloom(seasonLook('today',new Date('2025-04-01T04:00:00Z')).progress);
  assert.equal(flowers.visible,true);
  setBloom(progressOn(5,15));assert.equal(flowers.visible,true);
  setBloom(seasonLook('today',new Date('2025-05-16T04:00:00Z')).progress);
  assert.equal(flowers.visible,false);
});
