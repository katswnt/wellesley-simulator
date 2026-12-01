import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {atlasMarkers} from '../dist/atlas-markers.js';
import {places} from '../dist/places.js';

test('aerial pins and Google Earth links align with the simulated landmarks',()=>{
  const [left,north,right,south]=geo.atlasBounds;
  const height=south-north,width=right-left;
  for(const place of places){
    const {x,z}=geo.landmarks.find(p=>p.id===place.id);
    const [u,v,lat,lon]=atlasMarkers[place.id];
    assert.ok(Math.abs(left+u*width-x)<.01 && Math.abs(north+v*height-z)<.01,place.name);
    assert.ok(Math.abs((lon+71.3055)*111320*Math.cos(42.2932*Math.PI/180)-x)<.1,place.name);
    assert.ok(Math.abs((42.2932-lat)*111132-z)<.1,place.name);
  }
});
