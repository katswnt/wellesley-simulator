import {longfellowBasinFrame} from './longfellow-basin.js';

// Adam DeTour's 2026 fountain view shows a light understory crown in front
// of the tall trees and low foliage at the north end of the west wall.
export const longfellowUnderstory=[-132.5,151.8,7.2,3.1,2.48,25,1.9,.73,.24,.08];
export const longfellowUnderstoryFoliage=['#829d64','#90a872','#789558','#9baa71'];
export const longfellowGroundcover=[
  [3.52,.42,.54,.45,.50],
  [4.08,.63,.60,.57,.56],
  [4.53,.87,.54,.54,.50],
  [4.85,1.15,.48,.46,.42],
  [5.08,.55,.45,.43,.40],
  [4.37,1.66,.51,.43,.31],
].map(([u,v,rx,rz,height])=>[...longfellowBasinFrame.world(u,v),rx,rz,height]);
