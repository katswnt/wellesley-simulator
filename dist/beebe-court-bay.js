// The east-facing canted bay between Beebe's two lawn-side turret shafts.
// The 2018 floor plan locates the projection. In the College's Quad photo the
// cap meets the pale first-storey belt and the paneled apron meets the forecourt.
const front=[[-214.23,-205.12],[-212.86,-203.91],[-212.57,-200.15],[-213.98,-198.86]];

export function beebeBayFootprint(poly){
  const outline=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];outline.push(a);
    if(a[0]<-220||b[0]<-220||a[1]>front[0][1]||b[1]<front.at(-1)[1])continue;
    const join=([,z])=>[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z];
    outline.push(join(front[0]),...front,join(front.at(-1)));
  }
  return outline;
}

export function addBeebeCourtBay(along,{trim,plainWindows},groundHeight){
  const sill=49.10,top=51.91,base=Math.min(...front.map(p=>groundHeight(...p)))-.25;
  const stone='#cbbc9d',lip='#e1d7bb',frame='#c7c1a8';
  for(let i=0;i<3;i++){
    const [f,len]=along(front[i],front[i+1]),lights=i===1?4:1;
    f.rect(trim,0,len,base,sill,stone);
    f.rect(trim,0,len,sill-.11,sill+.04,lip,.075);
    f.rect(trim,0,len,sill+.04,top,frame);
    for(let n=0;n<lights;n++){
      const a=(n*len)/lights,b=((n+1)*len)/lights;
      f.rect(trim,a+.06,b-.06,sill-.66,sill-.14,'#a99e88',.014);
      f.rect(trim,a+.09,b-.09,sill-.63,sill-.18,stone,.023);
      f.rect(trim,a+.065,b-.065,sill+.085,top-.17,'#625f51',.012);
      // Keep the long lights slender behind the pale projecting mullions.
      const l=a+.105,r=b-.105,lo=sill+.13,hi=top-.23;
      plainWindows.quad(f.at(l,lo,.025),f.at(r,lo,.025),f.at(r,hi,.025),f.at(l,hi,.025),
        '#b5bca9',[[.13,.11],[.45,.11],[.45,.89],[.13,.89]]);
      f.rect(trim,a+.09,b-.09,top-.82,top-.77,frame,.045);
      for(const u of [a,b])f.rect(trim,Math.max(0,u-.054),Math.min(len,u+.054),sill+.04,top-.10,lip,.056);
    }
    f.rect(trim,0,len,top-.19,top-.075,stone,.052);
    f.rect(trim,0,len,top-.075,top+.025,lip,.094);
  }
  // A low continuous pale metal cap follows the angled window returns.
  const edge=front.map(([x,z],i)=>[x+(i%3?.12:0),top+.045,z+(i<2?-.075:.075)]);
  const backNorth=[front[0][0]-.06,top+.43,front[0][1]+.55];
  const backSouth=[front[3][0]-.06,top+.43,front[3][1]-.55];
  trim.tri(edge[0],edge[1],backNorth,'#8e9b8e');
  trim.quad(edge[1],edge[2],backSouth,backNorth,'#98a79a');
  trim.tri(edge[2],edge[3],backSouth,'#89978a');
}
