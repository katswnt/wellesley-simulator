// Each selection has its own invented approach in an independent coordinate
// system. The public 2018 study supplies room names and architectural character.
const study='https://www1.wellesley.edu/sites/default/files/assets/departments/environmentalscience/files/es300-2018-we-cycle.pdf';
function roomStudy(buildingId,id,label,page,width,depth,form='rectangle',leaves=1){
  const w=width/2,d=depth/2;
  let outline=[[-w,-d],[w,-d],[w,d],[-w,d]];
  if(form==='bay')outline=[[-w,-d+.8],[-w+1.1,-d-.4],[-w+2.7,-d-.4],[-w+3.8,-d],
    [w-3.8,-d],[w-2.7,-d-.4],[w-1.1,-d-.4],[w,-d+.8],[w,d],[-w,d]];
  if(form==='notch')outline=[[-w,-d],[w-1,-d],[w-1,-d+.95],[w,-d+.95],[w,d],[-w,d]];
  const doorHalf=leaves===2?.78:.50,source=study+'#page='+page;
  const basis='An independent room study inspired by the College’s 2018 drawing. Room size, furnishings, window placement and approach are illustrative.';
  const leftWindow=[[[-w,-d+.95],[-w,Math.min(d-.8,-d+2.6)]]];
  const windows=id==='beebe-hall-2018-110'?[[[-1.30,-d],[.14,-d]]]:form==='bay'?[[[-w+1.3,-d-.4],[-w+2.5,-d-.4]],[[w-2.5,-d-.4],[w-1.3,-d-.4]],...leftWindow]:leftWindow;
  return {id:id+'-study',buildingId,label,source,basis,illustrative:true,note:'Illustrative room study',
    halls:[[[-1.55,d],[1.55,d],[1.55,d+2.35],[-1.55,d+2.35]]],
    rooms:[{id,outline,windows,leaves,door:[[-doorHalf,d],[doorHalf,d]]}]};
}
// The two carpets meet along the open casing. Walkers and the ceiling see
// the outer boundary of one hall, including the short, invented offset.
const beebeApproach=[[-2.46,2.05],[-.18,2.05],[-.18,6.32],[-2.46,6.32]];
const beebeLanding=[[-.31,6.32],[-.31,6.67],[-.08,6.67],[-.08,8.12],[-1.55,8.12],
  [-1.55,10.4],[-3.30,10.4],[-3.30,6.67],[-2.33,6.67],[-2.33,6.32]];
const beebeHall=[...beebeApproach.slice(0,3),...beebeLanding,beebeApproach[3]];
export const residentialFloorPlans=[
  {id:'beebe-bedroom-colour-study',buildingId:'beebe-hall',label:'Beebe bedroom and hall',illustrative:true,
    source:'https://www.wellesley.edu/life-at-wellesley/housing',basis:'An alum’s photographs inform the furnishings, trim and carpet. Room size and hallway are illustrative.',
    // The colour change and dark opening are photographed. The offset beyond
    // them is a short invented walking space with no additional room entrances.
    note:'Alum photographs · illustrative layout',halls:[beebeHall],
    hallFloorSections:[{outline:beebeApproach},{outline:beebeLanding,carpet:[117,130,157]}],
    rooms:[{id:'beebe-hall-bedroom-and-hall',outline:[[-2.69,-2.05],[2.69,-2.05],[2.69,2.05],[-2.69,2.05]],
      door:[[-1.82,2.05],[-.82,2.05]],windows:[[[2.69,-1.38],[2.69,-.22]]],entryYaw:-.28}]},
  roomStudy('beebe-hall','beebe-hall-2018-living-room-126','Living room 126 study',152,12.8,9.6,'bay',2),
  roomStudy('beebe-hall','beebe-hall-2018-110','Room 110 study',152,5,3.5,'notch'),
  roomStudy('mcafee-hall','mcafee-hall-2018-first-floor-living-room','First-floor living room study',174,5.2,4.6),
  roomStudy('mcafee-hall','mcafee-hall-2018-first-floor-kitchen','First-floor kitchen study',174,5,4.4),
  roomStudy('dower-orchard','dower-orchard-2018-lounge-102','Lounge 102 study',174,8.2,6),
  roomStudy('tower-court','tower-court-tv-room-west','TV room A study',167,7.6,4.5,'rectangle',2),
  roomStudy('tower-court','tower-court-tv-room-east','TV room B study',167,7.4,4.6,'rectangle',2)
];
