import assert from 'node:assert/strict';
import {createGame} from '../../dist/game.js';
import {entrancePortals,nearestPortal} from '../../dist/room-directory.js';
import {crossesThreshold} from '../../dist/walk-in.js';

// Observe at the controller's normal reporting cadence, as the app does.
// This catches approach or collision errors that a threshold-only test misses.
export function verifyEntrances(world){
  let previous=null,crossed=null,time=0;
  const game=createGame(world,{onState(state){
    const portal=nearestPortal(state.x,state.z);
    if(!crossed&&previous&&state.active&&crossesThreshold(portal,previous,state))crossed=portal;
    previous=state.active&&state.move==='ground'?state:null;
  }});
  try{
    for(const [fps,run] of [[60,false],[15,true]]){
      for(const portal of entrancePortals){
        const [x,z]=portal.arrival,[dx,dz]=portal.door;
        world.setHistoricalWhitinHouse(portal.building.id==='whitin-house');
        game.start({x,z,yaw:Math.atan2(dx-x,dz-z)});
        previous=game.state;
        crossed=null;
        game.setTouchMove(0,1);
        game.setRun(run);
        for(let frame=0;frame<fps*9&&!crossed;frame++){
          time+=1/fps;
          game.update(1/fps,time);
        }
        assert.deepEqual(crossed?.door,portal.door,portal.building.name+' threshold at '+fps+' fps');
        assert.equal(crossed.building.id,portal.building.id);
      }
    }
    console.log('Crossed all '+entrancePortals.length+' exterior thresholds walking at 60 fps and running at 15 fps.');
  }finally{
    game.dispose();
  }
}
