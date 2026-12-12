import assert from 'node:assert/strict';
import test from 'node:test';
import {createJournal,clues,extras} from '../dist/journal.js';
import {huntStops} from '../dist/hunt-routes.js';

const here=s=>({x:s.target[0],z:s.target[1]});
test('the journal survives reload and a restart keeps notes private and intact',()=>{
  let raw='not JSON';
  const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s;}};
  let book=createJournal(storage);
  assert.equal(book.near(here(huntStops[0])),null);
  assert.equal(book.collect(huntStops[0].id),false);
  assert.equal(clues.length,huntStops.length);
  book.start();
  for(const stop of [...huntStops].reverse()){
    assert.equal(book.near(here(stop)),stop);
    assert.equal(book.collect(stop.id),true);
    assert.equal(book.collect(stop.id),false);
    assert.equal(book.near(here(stop)),null);
    book.write(stop.id,'<img> '+stop.id);
  }
  for(const [id] of extras)book.visit(id);
  book.write('campus','a'.repeat(4000));
  book=createJournal(storage);
  assert.ok(book.complete);
  assert.equal(book.note('campus').length,1200);
  book.restart();
  book=createJournal(storage);
  assert.equal(book.count,0);assert.ok(!book.complete);
  assert.ok(extras.every(([id])=>book.visited(id)));
  assert.equal(book.note(huntStops[0].id),'<img> '+huntStops[0].id);
});
test('unavailable storage, missing entries and overlapping approaches are safe',()=>{
  const book=createJournal({getItem(){throw Error();},setItem(){throw Error();}});
  book.start();
  assert.equal(book.saved,false);
  assert.equal(book.collect('toString'),false);
  const [molly,maze]=huntStops.slice(-2);
  assert.equal(book.near(here(molly),maze.id),null);
  assert.equal(book.near(here(molly),null,true),null);
  assert.equal(book.near(here(maze),null,true),maze);
  assert.equal(book.near({...here(maze),swimming:true}),null);
  assert.ok(book.collect(maze.id));assert.equal(book.count,1);
});
