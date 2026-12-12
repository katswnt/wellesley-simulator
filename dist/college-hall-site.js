// College Hall on the rise above Lake Waban, circa 1890. Guild (1891, pp. 421–22)
// records 475 by 150 feet, the entrance sightline, the skylights and the palms.
// The archaeology project places Center in Tower Courtyard. Registration, heights
// and room sizes are estimates. See the linked plans and photographs below.
export const collegeHallSources=[
  {label:'Center from ground level',url:'https://wellesleyhistory.wordpress.com/wp-content/uploads/2013/05/center_collegehall_byseaver_cropped.jpg'},
  {label:'The galleries in Center',url:'https://wellesleyhistory.wordpress.com/wp-content/uploads/2013/05/collegehall_cropped.jpg'},
  {label:'Building dates from the Town of Wellesley',url:'https://wellesleyma.gov/2298/Historic-Home-Plaque-Profiles'},
  {label:'Guild’s description, pp. 421–422',url:'https://www.govinfo.gov/content/pkg/GOVPUB-I16-3b1b5a216ba164040c2558c79c950411/html/GOVPUB-I16-3b1b5a216ba164040c2558c79c950411.htm'},
  {label:'Billings’s preliminary plan, figure 3',url:'https://images.historicnewengland.org/rs/12818/pdf/default.pdf#page=5'},
  {label:'The green and College Hall',url:'https://www1.wellesley.edu/sites/default/files/carousel_images/ss7730035_7730035_8401019.jpg'},
  {label:'Wellesley College Library photographs',url:'https://artsandculture.google.com/story/the-college-hall-fire-wellesley-college-library/xQURQ7jUnA8A8A?hl=en'},
  {label:'Seaver photographs and 1897 atlas',url:'https://wellesleyhistory.wordpress.com/2013/06/04/college-hall-wellesley-college/'},
  {label:'The Story of Wellesley by Florence Converse',url:'https://www.gutenberg.org/files/2362/2362-h/2362-h.htm'},
  {label:'College Hall and the 1914 fire',url:'https://www1.wellesley.edu/about/collegehistory/fire'},
  {label:'College Hall Archaeology Project',url:'https://sites.google.com/wellesley.edu/wchap/overview'}
];

export const collegeHallTimeline=[
  {date:'Sept 14, 1871',title:'The cornerstone',detail:'Pauline Durant laid the cornerstone on a hill above Lake Waban. Hammatt Billings drew the plans, which Henry Durant continued to revise.'},
  {date:'1875',title:'Wellesley opens',detail:'Students could go from their rooms to class, chapel, the library and dinner without leaving College Hall.'},
  {date:'Circa 1890',title:'The hall in this reconstruction',detail:'Period photographs and Marion Pelton Guild’s account guide this view. The colors, room dimensions and placement on the hill are estimates.'},
  {date:'March 17, 1914',title:'The fire',detail:'Everyone escaped. Students and faculty saved books, records and works of art. Classes resumed three weeks later.'},
  {date:'1915',title:'Tower Court',detail:'A new residence hall rose on the site. Over the next two decades, the College spread the old building’s many functions across campus.'},
  {date:'2017',title:'Reading the ground',detail:'Student archaeologists opened test pits near Claflin and in Tower Courtyard, including one at the site of the former indoor garden.'}
];

export const angle=17*Math.PI/180, floor=48, water=32.9, halfLength=475*.3048/2;
const c=Math.cos(angle),s=Math.sin(angle);
export const worldPoint=(u,v)=>[-264+u*c-v*s,92+u*s+v*c];
export const localPoint=(x,z)=>[(x+264)*c+(z-92)*s,-(x+264)*s+(z-92)*c];
export const clamp=(t,min=0,max=1)=>Math.max(min,Math.min(max,t));
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}

// Coordinates on the 1897 atlas are approximate. Long axis u grows eastward,
// v grows towards the lake. Heights here are relative to the Center floor.
export const pavilions=[
  {name:'center',x:0,z:0,w:21,d:32,top:14.2,roof:5.1,bays:7},
  {name:'west service',x:-68,z:-9,w:8.78,d:32,top:7.8,roof:2.9,bays:3},
  ...[-1,1].flatMap(sign=>[
    {name:'range',x:sign*27,z:0,w:34,d:16,top:12.4,roof:4,bays:10},
    {name:'cross wing',x:sign*45,z:0,w:15.2,d:32,top:14.2,roof:5,bays:4},
    {name:'north oriel',x:sign*45,z:-17.2,w:8.2,d:4,top:12.6,roof:3.5,bays:3},
    {name:'south oriel',x:sign*45,z:17.2,w:8.2,d:4,top:12.6,roof:3.5,bays:3},
    {name:'end',x:sign*58.4,z:0,w:12.2,d:16,top:12.4,roof:4,bays:4}
  ]),
  {name:'east end',x:67.89,z:0,w:9,d:16.8,top:13.2,roof:4.7,bays:3}
];
export const turrets=[
  ...[-1,1].flatMap(sign=>[
    {x:sign*21,z:8,r:2.5},
    {x:sign*58,z:-8,r:2.65},
    {x:sign*58,z:8,r:2.45},
    {x:sign*45,z:18,r:2.72,spire:true}
  ]),
  {x:-63,z:6,r:2.3,spire:true}
];
// The arch piers and gallery posts are shared with the drawing.
export const porchPosts=[-6,-2.35,2.35,6];
export const columns=[-5.4,-2.7,0,2.7,5.4].flatMap(x=>[-3.15,3.15].map(z=>[x,z]));
export const stair={x:8.1,start:-4.85,end:3.15,count:24,rise:4.35,halfWidth:1.16};

function anchor(id,label,detail,u,v,tx,tz,pitch,compare=false,area='outside'){
  const [x,z]=worldPoint(u,v),[a,b]=worldPoint(tx,tz);
  return {id,label,detail,x,z,yaw:Math.atan2(a-x,b-z),pitch,area,compare};
}
export const collegeHallAnchors=[
  anchor('green','Across the green','The long brick front stood above an open lawn. Photographs show young trees, a curved drive and the steep grass bank below the terrace.',72,-92,13,0,-.16,true),
  anchor('porch','The carriage porch','The central arches sheltered arrivals. Walk through the open doors and look straight ahead for the plants that greeted visitors.',0,-30,0,-16,-.23,true),
  anchor('garden','The garden in Center','Palms grew in a marble basin beneath the skylight. Ten granite columns framed this indoor court at the crossing of the main corridors.',-1.12,-8.68,-1.49,0,-.08,true,'inside'),
  anchor('arcade','Below the arches','Photographs show a checkered floor beside polished wood, potted plants and hanging lights. A stair on either side leads up to the gallery.',6.05,-2.17,0,.22,-.24,false,'inside'),
  anchor('gallery','Above the palms','Openwork railings edged the galleries. Look up for the glass roof and down for the garden visible from the entrance.',1.14,3.89,.69,0,.16,false,'inside'),
  anchor('east','The eastern pavilion','Paired windows, projecting bays and gabled dormers break up the long façade. The completed roofline differs from the earliest design.',87,-19,57,-2,-.23,true),
  anchor('water','Over Lake Waban','College Hall stood on the ridge above these wooded banks. Look back up the slope for the tall roof and the cross wings.',0,32,-2,78,.15,true),
  anchor('lake','Back towards the towers','Photographers looking back across the lake caught the narrow spires above the tree line. The shoreline and slope here are approximate.',-24,58,4,0,-.32,true),
  anchor('west','The kitchen wing','The lower wing at the west end housed the kitchen. College Hall also contained a dining room, chapel, library, laboratories and student rooms.',-94,-39,-56,-5,-.135,true)
];

// Modern shore samples rotated into this frame. Blend through the treed
// headlands off stage. No current roads, stairs or buildings enter the scene.
export function shore(u){
  return 84-22*smooth(-80,-134,u)+10*smooth(50,126,u)+.8*Math.sin(u*.078);
}
export function terrainHeight(u,v){
  const north=smooth(-26,-66,v),east=smooth(77,118,u),west=smooth(-76,-129,u);
  const margin=1-(1-north)*(1-east)*(1-west);
  const undulation=.46*Math.sin(u*.062)*Math.cos(v*.12)+.31*Math.sin((u+v)*.098);
  const green=(-7.4+undulation-1.35*smooth(-50,95,u))*margin;
  const bank=smooth(27,shore(u)+3,v);
  const hill=3.5*smooth(125,183,Math.max(Math.abs(u),-v));
  const near=(green+hill)*(1-bank)+(water-floor-.22)*bank;
  return near+(23+8*Math.cos(.018*u))*smooth(278,362,v);
}
export function siteHeight(u,v){
  if(Math.abs(u)<=6.315&&v>=-22.15&&v< -16)return .078;
  if(Math.abs(u)<10.5&&v>=-16&&v<=15){
    if(v>=stair.end)return stair.rise;
    if(Math.abs(Math.abs(u)-stair.x)<stair.halfWidth&&v>=stair.start){
      return stair.rise/stair.count*(1+Math.floor(stair.count*(v-stair.start)/(stair.end-stair.start)));
    }
    return 0;
  }
  return terrainHeight(u,v);
}

const inBox=(x,z,cx,cz,w,d,r)=>Math.abs(x-cx)<w/2+r&&Math.abs(z-cz)<d/2+r;
export function openSite(u,v,trees=[]){
  const r=.32;
  if(Math.abs(u)>128||v< -126||v>shore(u)-4)return false;
  if(Math.abs(u)<10.5+r+.13&&v>=-16-r-.13&&v<16+r+.13){
    if(v< -9)return Math.abs(u)<1.76-r;
    if(v>8.5-r||Math.abs(u)>9.9-r)return false;
    const edge=Math.abs(Math.abs(u)-stair.x),lane=edge<stair.halfWidth-r;
    if(v>=stair.end)return lane||v>stair.end+r+.10;
    if(v>stair.end-.47&&!lane)return false;
    if(v>stair.start-r&&edge<stair.halfWidth+r&&!lane)return false;
    if(Math.abs(u)<4.48+r&&Math.abs(v)<1.85+r)return false;
    if(columns.some(([x,z])=>Math.hypot(u-x,v-z)<.27+r))return false;
    return true;
  }
  if(pavilions.some(b=>inBox(u,v,b.x,b.z,b.w,b.d,r+.13)))return false;
  if(turrets.some(t=>Math.hypot(u-t.x,v-t.z)<t.r+r+.13))return false;
  if(inBox(Math.abs(u),v,6,-16.24,.55,.49,r))return false;
  if(porchPosts.some(x=>inBox(u,v,x,-22,.78,.74,r)))return false;
  if(inBox(u,v,73.18,0,1.7,3.9,r))return false;
  return !trees.some(t=>Math.abs(t.u-u)<1.5&&Math.hypot(t.u-u,t.v-v)<r+t.radius);
}

export function siteWalker(trees){
  const groundHeight=(x,z)=>floor+siteHeight(...localPoint(x,z));
  const canWalk=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&openSite(...localPoint(x,z),trees);
  function move(x,z,dx,dz){
    let [u,v]=localPoint(x,z);
    if(!Number.isFinite(dx+dz))return {x,z};
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09));
    const du=(dx*c+dz*s)/n,dv=(-dx*s+dz*c)/n;
    for(let k=0;k<n;k++){
      if(openSite(u+du,v,trees))u+=du;
      if(openSite(u,v+dv,trees))v+=dv;
    }
    [x,z]=worldPoint(u,v);
    return {x,z};
  }
  function nearest(x,z){
    let result=null,best=Infinity;
    for(const a of collegeHallAnchors){
      const d=Math.hypot(x-a.x,z-a.z);
      if(d<best&&d<(a.area==='inside'?4:10)){best=d;result=a;}
    }
    return result;
  }
  return {groundHeight,canWalk,move,nearest};
}
