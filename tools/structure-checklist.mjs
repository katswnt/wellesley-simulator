import {facultyExteriorReview} from './faculty-exterior-review.mjs';
import {academicExteriorReview} from './academic-exterior-review.mjs';
import {residenceExteriorReview} from './residence-exterior-review.mjs';
import {campusExteriorReviewA} from './campus-exterior-review-a.mjs';
import {campusExteriorReviewB} from './campus-exterior-review-b.mjs';
import {datedFacadeClimbers} from '../dist/facade-climbers.js';
import {exteriorLookouts} from '../dist/exterior-lookouts.js';
import {geo} from '../dist/map-data.js';
import {buildings,roomsIn} from '../dist/room-directory.js';
import {footprintReview} from './survey-footprint-index.mjs';
import {campusSculptures,museumMap} from '../dist/sculpture-sites.js';

const fieldMap='https://www.wellesley.edu/campus-map';
const inventory='https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/Wellesley_College_Buildings/FeatureServer/0';
const state='https://www.mass.gov/info-details/massgis-data-building-structures-2-d';
const accessMap='https://wellesley-college.files.svdcdn.com/production/campus-map/Access_Map_05_22_2026.pdf';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(u,t)=>'<a href="'+escape(u)+'">'+escape(t)+'</a>';

const greenhouseAnnexes={
  302:'<p>The round Durant Camellia Pavilion joins the curved glasshouse at the courtyard. The pavilion’s pale plinth, louvered sill and framed roof leaves surround the large camellia. Its broad crown stands out against the pale rear wall. The branch pattern and roof opening angle are approximate. '+link('https://www.kvarch.net/projects/wellesley-college-global-flora','Architect’s photographs')+'</p>',
  303:'<p id="visitor-center-planting">At the Botanic Gardens Visitor Center, a climbing plant covers the left brick return and reaches the timber canopy above the green door. The model follows the photographed curve of the solid canopy, green door, left-side foliage and bare posts on the right. The garden inventory separately records a climbing hydrangea in front of the wall on the right. The identity of the plant over the door is unknown. '+link('https://www.wellesley.edu/about-us/offices-departments/wellesley-college-botanic-gardens/visit','College entrance photograph')+' · '+link('https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/WCBG_Map_26Oct2022_WFL1/FeatureServer/13/719','College hydrangea record')+' · '+link('https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/WCBG_Map_26Oct2022_WFL1/FeatureServer/24/5','Mapped visitor entrance')+'</p>'
};

function sourceLabel(url){
  if(url.endsWith('/investment-office'))return 'College Investment Office';
  if(url.includes('/abbrevs'))return 'College directory';
  if(url.includes('mass.gov'))return 'MassGIS';
  if(url.includes('wellesleyma.gov')||url.includes('wellesley.jfryan.net'))return 'Town record';
  if(url.includes('google.com'))return 'College housing';
  if(url.includes('Access_Map'))return '2026 College map';
  if(url===fieldMap)return 'Campus map';
  return new URL(url).hostname.replace(/^www[0-9]*\./,'');
}

function earthView(building){
  const [lon,lat]=geo.origin,[x,z]=building.center;
  const north=lat-z/111132,east=lon+x/(111320*Math.cos(lat*Math.PI/180));
  return 'https://earth.google.com/web/search/'+north.toFixed(6)+','+east.toFixed(6);
}

const notes=[...residenceExteriorReview,...academicExteriorReview,...campusExteriorReviewA,...campusExteriorReviewB,...facultyExteriorReview];
export const exteriorReviews=new Map(notes.map(r=>[r.id,r]));
if(notes.length!==exteriorReviews.size||notes.length!==buildings.length||buildings.some(b=>!exteriorReviews.has(b.id))){
  throw Error('Every directory building needs an individual exterior and landscape comparison.');
}
const labels={checked:'Street photograph compared',partial:'Partial photographic evidence',aerial:'Aerial comparison only',unverified:'Street reference still needed'};
// The same, as counts: “65 compared with a street photograph”.
const counted={checked:'compared with a street photograph',partial:'with partial photographic evidence',aerial:'compared from the air only',unverified:'still waiting for a street reference'};
function exteriorCard(b){
  const r=exteriorReviews.get(b.id),growth=datedFacadeClimbers.find(c=>c.id===b.id);
  const n=Object.keys(exteriorLookouts).indexOf(b.id);
  const route='../../?facade='+b.id;
  const historic=b.id==='whitin-house';
  return '<details class="exterior-record" id="review-'+b.id+'"><summary>'+escape(b.name)+' · '+escape(labels[r.status]||labels.partial)+'</summary>'+
    '<a class="exterior-thumb '+({'houghton-chapel':'facade-houghton ','pendleton-east':'facade-pendleton-east '}[b.id]??'')+'facade-col-'+(n%9)+' facade-row-'+Math.floor(n/9)+'" href="'+route+'" aria-label="View '+escape(b.name)+' at walking height"></a>'+
    '<p id="evidence-'+b.id+'"><b>Exterior</b> '+escape(r.observed)+'</p><p><b>Planting</b> '+escape(r.flora)+'</p>'+
    '<p><b>In the simulator</b> '+escape(r.comparison)+'</p>'+
    (r.positionProof?'<p><b>Footprint evidence</b> '+escape(r.positionProof)+' '+link(r.parcel,'Town parcel record')+' · '+link(r.addressSource,'MassGIS address points')+'</p>':'')+
    (growth?'<p><b>Climbing plants</b> '+escape(growth.notes)+' '+link(growth.source,growth.sourceLabel)+' · '+link(growth.detail,growth.detailLabel)+'</p>':'')+
    '<p>'+link(r.source,r.sourceLabel||r.photoDate||(r.status==='unverified'?'Building identification':'Open visual reference'))+
    (r.references||[]).map(([label,url])=>' · '+link(url,label)).join('')+' · '+link(route,historic?'Walk here in 2023':r.viewLabel||'View from the path')+
    (r.walks||[]).map(([label,query])=>' · '+link('../../?'+query,label)).join('')+
    (historic?' · '+link('../../?visit=whitin-house-site','See the present-day site')+' · '+link('https://www.wellesleyma.gov/Archive/ViewFile/Item/663','Town demolition permit'):'')+'</p></details>';
}
function evidenceGaps(exhibitBuildings){
  const groups=[
    ['Street photograph still needed',buildings.filter(b=>exteriorReviews.get(b.id).status==='unverified')],
    ['Only aerial evidence',buildings.filter(b=>exteriorReviews.get(b.id).status==='aerial')],
    ['Partial photographic evidence',buildings.filter(b=>exteriorReviews.get(b.id).status==='partial')],
    ['Interior represented by an exterior exhibit',exhibitBuildings,'visit-info-']
  ];
  const sections=groups.filter(([,items])=>items.length).map(([heading,items,prefix='evidence-'])=>{
    const links=[...items].sort((a,b)=>a.name.localeCompare(b.name)).map(b=>'<li>'+link('#'+prefix+b.id,b.name)+'</li>').join('');
    return '<h3>'+heading+' ('+items.length+')</h3><ul>'+links+'</ul>';
  });
  return '<details id="reference-gaps" class="reference-gaps"><summary>Buildings that still need photographs or interiors</summary>'+sections.join('')+'</details>';
}
function likenessGaps(){
  const rows=buildings.flatMap(b=>{
    const note=exteriorReviews.get(b.id).nextComparison;
    return note?['<li>'+link('#review-'+b.id,b.name)+' · '+escape(note)+'</li>']:[];
  });
  return '<details id="likeness-gaps" class="reference-gaps"><summary>Where the model still differs from the photographs</summary><ul>'+rows.join('')+'</ul></details>';
}
export function makeChecklist(collegeIndex=[]){
  const mapped=new Set(buildings.map(b=>b.footprint));
  const campus=geo.buildings.map((b,i)=>({b,i,review:footprintReview.get(i)??[0,[],[]]}))
    .filter(({i,review})=>review[0]||mapped.has(i)||review[2].length);
  const exhibitBuildings=buildings.filter(b=>roomsIn(b.id).every(r=>r.kind==='architectural-study'));
  const exhibitCount=exhibitBuildings.length;
  const blocks=campus.map(({b,i,review})=>{
    const entries=buildings.filter(s=>s.footprint===i);
    const annex=greenhouseAnnexes[i];
    const name=entries.map(b=>b.name).join(' / ')||b.name||'Mapped structure '+i;
    let text='';
    for(const ent of entries){
      const studies=roomsIn(ent.id);
      const exhibit=studies.every(r=>r.kind==='architectural-study');
      const porch=studies.length===1&&studies[0].setting==='covered outdoor porch';
      text+='<div id="visit-info-'+ent.id+'">'+link('../../?inside='+ent.id,'Enter '+ent.name)+(exhibit?' · Virtual model exhibit':porch?' · Covered outdoor porch':' · '+studies.length+' room '+(studies.length===1?'entry':'entries'))+' · '+link('../../?outside='+ent.id,'Walk to doorway')+' · '+link(earthView(ent),'Google Earth')+'</div>';
    }
    if(annex){
      text=link('../../?visit=global-flora','Enter the greenhouse complex');
      if(i===303)text+=' · '+link('../../?outside=global-flora','Walk to the visitor entrance');
    }
    if(!text)text='Exterior only. The state inventory and aerial show a small utility structure. A visitor doorway is unverified.';
    const evidence=entries.map(exteriorCard).join('')||annex||'<p>The 2025 aerial shows a small roof in tree cover near the pond. The wall finish and understory are unresolved.</p>';
    const survey=(b.roofSurvey?'LiDAR roof':'Mapped outline');
    const reference=review[1].length?link(inventory+'/query?f=pjson&where=OBJECTID%3D'+review[1][0][0]+'&outFields=BldgName%2CSTRUCT_ID&returnGeometry=false','College GIS '+review[1][0][0]):link(state,'MassGIS');
    return {name,html:'<tr><th scope="row">'+escape(name)+'</th><td>'+text+'</td><td>'+survey+' · '+reference+evidence+'</td></tr>'};
  }).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
  const details=collegeIndex.map(r=>'<tr><th scope="row">'+escape(r.name)+'</th><td>'+escape(r.code||'—')+'</td><td>'+escape([r.sourceStatus,r.note].filter(Boolean).join('. '))+'</td><td>'+r.sources.map(s=>Array.isArray(s)?link(s[1],s[0]):typeof s==='string'?link(s,sourceLabel(s)):link(s.url,s.label||s.title||'Source')).join(' · ')+'</td></tr>').join('');
  return '<section id="checklist"><h2>Structure checklist</h2><p>'+campus.length+' individual footprints in the mapped campus boundary or identified as College buildings. Connected wings can share one footprint. Of the '+buildings.length+' buildings you can enter, '+(buildings.length-exhibitCount)+' have rooms or a covered porch drawn from published references or residents’ photographs, and '+exhibitCount+' open into an exhibit of the building’s exterior.</p><p>Open a building’s exterior comparison to see the simulator view, the visual reference, the planting, and the differences still visible from the path. A photograph covers the pictured elevation. Aerial imagery can establish the roof and canopy while leaving the walls and understory unresolved.</p><p id="exterior-reviews">'+Object.keys(labels).map(k=>'<strong>'+notes.filter(r=>r.status===k).length+'</strong> '+counted[k]).join(' · ')+'.</p><p>'+link(fieldMap,'College campus map')+' · '+link(accessMap,'2026 College access map')+' · '+link(inventory,'College GIS')+' · '+link(state,'MassGIS')+'</p>'+likenessGaps()+evidenceGaps(exhibitBuildings)+'<div class="survey-table"><table><thead><tr><th>Structure</th><th>Visit</th><th>Exterior evidence</th></tr></thead><tbody>'+blocks.map(row=>row.html).join('')+'</tbody></table></div></section>'+
    (details?'<details class="college-index"><summary>Check the College building directory, including historical names and sites outside the walking map</summary><div class="survey-table"><table><thead><tr><th>College listing</th><th>Code</th><th>Finding</th><th>Reference</th></tr></thead><tbody>'+details+'</tbody></table></div></details>':'');
}

export function sculptureGuide(){
  return '<section id="sculpture"><h2>Outdoor sculpture</h2><p>The Davis Museum’s spring 2025 map documents these nine works. Walk to each approximate site to see an original schematic interpretation and its label. '+link(museumMap,'Museum sculpture map')+'.</p><ul>'+campusSculptures.map(s=>'<li>'+link('../?art='+encodeURIComponent(s.id),s.name)+' · '+escape(s.artist)+', '+escape(s.year)+' · '+escape(s.location)+'</li>').join('')+'</ul><p>The '+link('../?visit=tower-court-drive&light=day','two-faced figure at Tower Court')+' stands in a stone basin beside the carriage drive. Photographs show both faces. '+link('https://theswellesleyreport.com/artsentertainment/wellesley-outdoor-art-gallery/','Tower Court photographs')+'</p><p>'+link('../?visit=longfellow-fountain&light=day','Visit Longfellow Fountain')+' beside the west wall of Clapp Library. The College’s summer 2026 photo shows small jets rising from the reflecting pool. '+link('https://magazine.wellesley.edu/issues/summer-2026/reimagined','Library photographs')+'</p><p>'+link('../?visit=bates-persephone&light=day','Visit Persephone outside Bates Hall')+'. The College identifies John Rood’s 1952 carved flower bud; the model interprets its pierced shape, low slab, and brick court. The number of carved faces and exact court position are approximate. '+link('https://magazine.wellesley.edu/issues/fall-2025/105-115-objects-of-interest','College account and archival photograph')+' · '+link('https://theswellesleyreport.com/artsentertainment/wellesley-outdoor-art-gallery/','2017 ground photograph')+'</p></section>';
}
