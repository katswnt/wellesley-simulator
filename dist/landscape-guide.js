import {arboretumWalks,nearLandscape} from './landscape-sites.js';

const access='https://www.wellesley.edu/visiting-campus';
const gardenMap='https://wellesley-college.files.svdcdn.com/production/2025-ODG-Map.pdf?dm=1787585647';

// Frame a virtual telephoto view over the lake. Crop the middle band of
// the frame on a phone. The walker and the route never leave Tupelo Point.
function lakeView(world,canvas){
  const {camera,renderer}=world;
  if(!camera||!renderer)return false;
  const source=renderer.domElement,ctx=canvas.getContext('2d');
  if(!ctx||!source.width||!source.height)return false;
  const position=camera.position.clone(),rotation=camera.quaternion.clone(),fov=camera.fov;
  try{
    const width=Math.min(source.width,source.height*1.6),height=width/1.6;
    canvas.width=width;canvas.height=height;
    camera.position.set(-70,37.75,652);camera.lookAt(-64,39,754);
    camera.fov=360/Math.PI*Math.atan(.46*source.height/width);camera.updateProjectionMatrix();
    world.render();
    ctx.drawImage(source,(source.width-width)/2,(source.height-height)/2,width,height,0,0,width,height);
    return true;
  }finally{
    camera.position.copy(position);camera.quaternion.copy(rotation);camera.fov=fov;
    camera.updateProjectionMatrix();world.render();
  }
}

export function openTopiaryView(world,showPanel,dialog){
  const alt='Clipped evergreen spires, globes and tiers on seven grassy terraces rising from a stone lakeside railing.';
  showPanel('Hunnewell topiary','<section class="landscape-guide topiary-view">'+
    '<p><strong>Private shore.</strong> Enjoy this virtual view from the College side of Lake Waban.</p>'+
    '<figure><img src="./assets/hunnewell-garden.webp" width="1152" height="720" alt="'+alt+'">'+
    '<canvas hidden role="img" aria-label="'+alt+'"></canvas>'+
    '<figcaption aria-live="polite">Italian garden · Daytime model</figcaption></figure>'+
    '<button class="paper-btn" hidden type="button">Zoom in with the current light</button>'+
    '<p>Look south from Tupelo Point. A pale balustrade follows the shoreline below the Hunnewell estate. '+
    'Count the seven terraces and look for a red roof among the clipped evergreens.</p>'+
    '<p>The estate and shore path are private. This model interprets the '+
    '<a href="https://wellesleyma.gov/DocumentCenter/View/1028/2015-Open-Space-and-Recreation-Plan-PDF#page=16" target="_blank" rel="noreferrer">historic garden (PDF)</a>. '+
    '<a href="'+access+'" target="_blank" rel="noreferrer">Current campus access</a></p></section>');
  const guide=dialog.querySelector('.topiary-view');
  if(!guide||!world?.renderer)return;
  const toggle=guide.querySelector('button'),img=guide.querySelector('img');
  const canvas=guide.querySelector('canvas'),caption=guide.querySelector('figcaption');
  toggle.hidden=false;
  toggle.onclick=()=>{
    const zoom=canvas.hidden;
    if(zoom&&!lakeView(world,canvas))return;
    img.hidden=zoom;canvas.hidden=!zoom;
    caption.textContent='Italian garden · '+(zoom?'Virtual lake view in the current light':'Daytime model');
    toggle.textContent=zoom?'See all seven terraces':'Zoom in with the current light';
  };
}

function arboretumGuide(showPanel,dialog,route){
  showPanel('H. H. Hunnewell Arboretum','<section class="landscape-guide arboretum-guide">'+
    '<p>Follow the mown paths through the open hills of the College Botanic Gardens. '+
    'In this model, spring fills the shallow pool and brings color to Azalea Hill.</p>'+
    '<p>Choose a walk to mark it on your map.</p><div class="garden-walks"></div>'+
    '<p role="status"></p><a href="'+gardenMap+'" target="_blank" rel="noreferrer">College outdoor garden map (PDF)</a></section>');
  const guide=dialog.querySelector('.arboretum-guide');
  if(!guide)return;
  for(const site of arboretumWalks){
    const button=document.createElement('button');
    button.type='button';button.className='paper-btn';button.textContent=site.name;
    button.onclick=()=>{
      if(route(site))dialog.close();
      else guide.querySelector('[role=status]').textContent='No clear walk from here. Try a nearby path.';
    };
    guide.querySelector('.garden-walks').append(button);
  }
}

export function createLandscapeGuide({world,prompt,showPanel,dialog,route}){
  let nearby=null;
  prompt.onclick=()=>{
    if(nearby?.id==='hunnewell-arboretum')arboretumGuide(showPanel,dialog,route);
    else if(nearby?.id==='closed-shore')showPanel('Private shoreline',
      '<p>Turn back here. The lake path does not make a public loop. Find Tupelo Point on your map for a view across the water.</p>'+
      '<p><a href="'+access+'" target="_blank" rel="noreferrer">Wellesley’s campus access guide</a></p>');
    else if(nearby)openTopiaryView(world,showPanel,dialog);
  };
  return state=>{
    const next=nearLandscape(state);
    if(next===nearby)return nearby;
    nearby=next;prompt.hidden=!nearby;
    if(nearby)prompt.textContent=nearby.id==='closed-shore'?'Private shoreline · Turn back':
      nearby.id==='hunnewell-arboretum'?'Explore the arboretum':'See the topiary garden';
    return nearby;
  };
}
