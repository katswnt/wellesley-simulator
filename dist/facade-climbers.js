// The projecting Rhoades-side Founders gable stands between long dormered
// ranges, across the building from its north entrance. Compare the summer
// College view with Daderot's close view of the gable and adjacent dormers.
import {seeded} from './landscape-kit.js';

export const datedFacadeClimbers=[{
  id:'founders-hall',
  face:'Downhill Rhoades-side projecting gable and adjoining western dormer',
  source:'https://wellesley-college.files.svdcdn.com/production/administrative-departments/Finance-and-administration/Controller/Annual-report/annualreport2007.pdf#page=42',
  sourceLabel:'2007 College annual report',
  detail:'https://commons.wikimedia.org/wiki/File:Founders_Hall_-_Wellesley_College_-_DSC09624.JPG',
  detailLabel:'July 2011 close-up',
  photoDate:'Published 2007 and photographed July 2011',
  notes:'Climbers surround the gable windows and extend onto one neighboring dormer. Their present extent and species are unverified.'
},{
  id:'alumnae-hall',
  face:'Brick beside the lawn arcade and a short strip above the upper windows',
  source:'https://www1.wellesley.edu/sites/default/files/assets/departments/alumnae/files/clubfiles/clubs2010forweb.pdf#page=1',
  sourceLabel:'2010 Alumnae handbook cover',
  detail:'https://www.fisherdachs.com/portfolio/wellesley-college-barstow-stage-at-alumnae-hall/',
  detailLabel:'Renovation photographs',
  photoDate:'Published 2010',
  notes:'The handbook cover shows summer climbing foliage beside the arcade. The College campus-map photograph shows exposed brick. Species and current coverage are unverified.'
}];

function climber(f,trim,random){
  const colors=['#526b40','#667948','#788a52','#68864e','#839356'];
  function leaf(cx,y,r){
    const d=.21+random()*.036,tip=f.pt(cx-.045*r,y-.14*r,d+.023),mid=f.pt(cx,y,d+.061);
    const outline=[tip,f.pt(cx-.145*r,y+.077*r,d),f.pt(cx-.057*r,y+.093*r,d+.006),
      f.pt(cx+.006*r,y+.14*r,d),f.pt(cx+.066*r,y+.08*r,d),f.pt(cx+.13*r,y+.072*r,d)];
    const c=colors[Math.floor(random()*colors.length)];
    for(let i=0;i<outline.length;i++)trim.tri(mid,outline[i],outline[(i+1)%outline.length],c);
  }
  function stem(center,lo,hi,width,phase=0,leavesPerRow=5){
    let previous=null;
    const rows=Math.ceil((hi-lo)*3.7),bend=random()*2;
    for(let j=0;j<=rows;j++){
      const y=lo+(hi-lo)*j/rows,t=center+(Math.sin(j*.29+phase)*.26+Math.sin(j*.62+bend)*.11)*width;
      const breadth=width*(.78+.32*Math.sin(j*.27+bend));
      if(previous){
        trim.quad(f.pt(previous[0]-.021,previous[1],.193),f.pt(previous[0]+.021,previous[1],.193),f.pt(t+.014,y,.195),f.pt(t-.014,y,.195),'#6e674c');
      }
      // Small overlapping masses give dense mature growth in the summer view.
      const sprawl=.16+.10*random(),h=.12+.055*random(),a=f.pt(t-sprawl,y-.015,.204),b=f.pt(t+.08,y-h,.202);
      const c=f.pt(t+sprawl,y+.015,.202),d=f.pt(t-.03,y+h,.204);
      trim.quad(a,b,c,d,colors[Math.floor(random()*3)]);
      for(let k=0;k<leavesPerRow;k++)leaf(t+(random()-.5)*breadth,y+(random()-.5)*.32,.81+random()*.97);
      previous=[t,y];
    }
  }
  return {leaf,stem};
}

export function addFoundersClimbers(f,trim){
  if(f.index!==46&&f.index!==48)return;
  const random=seeded(1901+f.index),projecting=f.index===48;
  const x=projecting?f.len*.5:f.len*.90;
  const floor=f.floor(x),height=f.eave-floor,{leaf,stem}=climber(f,trim,random);
  if(projecting){
    for(const z of [.065,.135,.208,.795,.855,.931]){
      stem(f.len*z,floor+.33,f.eave-.67+random()*1.18,1.13,z*9);
    }
    // The windows remain exposed within the band of growth.
    for(const y of [floor+height*.45,f.eave-.32])for(let i=0;i<37;i++)
      leaf(x+(i/36-.5)*(f.len-.98),y+.18*Math.sin(i*.5)+(random()-.5)*.28,.84+random()*.6);
  }else{
    for(const side of [-1,1])stem(x+side*1.32,f.eave-2.65,f.eave+.87,.64);
  }
}

export function addAlumnaeClimbers(face,trim,floor){
  const random=seeded(2010),mid=face.len/2;
  const {stem,leaf}=climber({pt:face.p},trim,random);
  // Right of the outer arch, inside the otherwise blank brick panel. The
  // much narrower footprint than the 2010 cover reflects the bare later view.
  stem(mid-6.01,floor+.69,floor+3.39,.47,.23,2);
  stem(mid-6.37,floor+1.72,floor+2.83,.32,.85,1);
  // A short patch of high brick, above the three upper sashes and their trim.
  for(let j=0;j<21;j++){
    leaf(mid-4.62+j*.09,floor+7.53+Math.sin(j*.34)*.10+(random()-.5)*.07,.83+random()*.18);
  }
}
