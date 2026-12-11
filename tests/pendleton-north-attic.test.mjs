import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {clearPendletonWestEnd} from '../dist/pendleton-quad-front.js';
import {pendletonAtticSurvey,pendletonNorthAttics,atticFrame,addPendletonNorthAttics} from '../dist/pendleton-north-attic.js';

// The highest point of any survey face over the flat roof in front of an
// attic wall, within its run, sampled inside each face.
function highestInFront(survey,line){
  const {station}=atticFrame(line);let worst=-Infinity;
  for(let i=0;i<survey.t.length;i+=3){
    const p=survey.t.slice(i,i+3).map(k=>[...station(survey.v[3*k]/10,survey.v[3*k+2]/10),survey.v[3*k+1]/10]);
    for(const w of [[.6,.2,.2],[.2,.6,.2],[.2,.2,.6],[1/3,1/3,1/3]]){
      const [t,d,y]=[0,1,2].map(c=>w[0]*p[0][c]+w[1]*p[1][c]+w[2]*p[2][c]);
      if(t>line.from+.3&&t<line.to-.3&&d>.15&&d<3)worst=Math.max(worst,y-line.foot);
    }
  }
  return worst;
}

test('Pendleton’s north attic walls stand clear of the surveyed roof in front of them',()=>{
  const raw=clearPendletonWestEnd(geo.buildings[48].roofSurvey),fixed=pendletonAtticSurvey(raw);
  for(const line of pendletonNorthAttics){
    // The laser mesh ramps up across each wall's line; the cleaned mesh stays down on the flat roof.
    assert.ok(highestInFront(raw,line)>1.5,`edge ${line.edge}: the raw survey ramps in front of the wall`);
    assert.ok(highestInFront(fixed,line)<line.windows.sill-line.foot+.3,`edge ${line.edge}: nothing of the survey rises in front of the windows`);
  }
});

test('each attic wall carries its row of windows between the flat roof and the eave',()=>{
  const quads=name=>{const list=[];return {name,list,quad:(...q)=>list.push(q.slice(0,4)),tri:()=>{}};};
  const parts={bricks:quads('bricks'),trim:quads('trim'),roofs:quads('roofs'),plainWindows:quads('glass'),wallColor:'#a36751',roofColor:'#575e63'};
  addPendletonNorthAttics(parts);
  const lights=pendletonNorthAttics.reduce((n,l)=>n+l.windows.count*l.windows.lights,0);
  assert.equal(parts.plainWindows.list.length,lights);
  for(const line of pendletonNorthAttics){
    const {sill,head,first,spacing,count,width}=line.windows;
    assert.ok(sill>line.foot+.25&&head<line.eave-.2,`edge ${line.edge}: the windows sit inside the wall`);
    assert.ok(first-width/2-.16>0&&first+(count-1)*spacing+width/2+.16<line.to-line.from,`edge ${line.edge}: the row stays inside the wall's run`);
  }
});
