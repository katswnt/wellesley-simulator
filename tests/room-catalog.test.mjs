import assert from 'node:assert/strict';
import test from 'node:test';
import {academicRooms} from '../dist/room-catalog.js';
import {residenceRooms} from '../dist/residence-rooms.js';
import {gardenRooms} from '../dist/garden-rooms.js';
import {roomsIn, matchingRooms} from '../dist/room-directory.js';

import {societyRooms} from '../dist/society-rooms.js';

const rooms = [...academicRooms, ...residenceRooms, ...gardenRooms, ...societyRooms];

test('every published room has a unique deep link and a source in the playable directory', () => {
  const seen = new Set();
  for (const room of rooms) {
    assert.ok(!seen.has(room.id), room.id);
    seen.add(room.id);
    assert.ok(roomsIn(room.buildingId).includes(room), room.id);
    assert.ok(room.name && room.basis && room.source, room.id);
    const references = [room.source, room.recordSource, room.photoPage, room.listingSource, ...(room.sources || [])];
    for (const reference of references.filter(Boolean)) {
      const url = new URL(reference);
      assert.equal(url.protocol, 'https:', room.id);
      assert.match(url.hostname, /^[\w.-]+\.[a-z]+$/i, room.id);
      assert.equal(url.username + url.password, '', room.id);
    }
  }
});

test('academic room panels explain network-restricted sources and distinguish photos from layout estimates', () => {
  for (const room of academicRooms) {
    if (new URL(room.source).pathname === '/class_schedule/classes.php') {
      assert.match(room.basis, /campus network/i, room.id);
    }
    if (room.photoPage) {
      assert.match(room.basis, /photograph/i, room.id);
      assert.match(room.basis, /illustrative/i, room.id);
      assert.ok(room.features.length, room.id);
    }
    if (room.capacity !== undefined) {
      assert.ok(Number.isInteger(room.capacity) && room.capacity > 0, room.id);
    }
  }
});


test('room search accepts classroom codes and punctuation from housing listings', () => {
  const ids = query => matchingRooms(query).flatMap(({rooms}) => rooms.map(room => room.id));
  assert.deepEqual(ids('Sev room 232A'), ['severance-hall-232-a']);
  assert.deepEqual(ids('PNW 212'), ['pendleton-west-212']);
  assert.deepEqual(ids('Stone-Davis #348'), ['stone-davis-hall-stone-348']);
  assert.deepEqual(ids('PNW312'), ['pendleton-west-312']);
  assert.deepEqual(ids('Room 312 PNW'), ['pendleton-west-312']);
  assert.deepEqual(ids('SCI-L037'), ['science-center-l037']);
  assert.deepEqual(ids('BEB314'), ['beebe-hall-2018-314']);
  assert.deepEqual(ids('The Focus'), ['science-center-focus']);
});
