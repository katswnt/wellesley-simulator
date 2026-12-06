// Beebe's road-facing pavilion, visible in the College housing photograph and
// the town's historical profile. Coordinates and metres match the Quad survey.
const pale='#d9c7a8',sunlit='#e8d9be',shade='#ac967f',brick='#995e52';

// Wellesley's 2017 photograph shows two loose groups against the Quad wing.
// Their envelopes follow class-3 returns 1–2 m above local ground in 2021.
// Individual lobes and their green shades represent the photographed growth.
export function addBeebeFoundationPlanting(clusters,distant,crownSites,hAt){
  const lobes=[
    [-210.1,-222.4,.90,1.02,1.17],[-210.8,-223.8,1.04,1.14,1.54],[-211.2,-225.3,.79,.98,1.67],
    [-210.1,-229.6,1.04,1.22,1.72],[-209.8,-231.0,1.26,1.31,1.90],[-210.7,-232.4,.98,1.21,1.55]
  ];
  for(const [i,[x,z,rx,rz,height]] of lobes.entries()){
    const y=hAt(x,z)+height*.50,tint=['#5f784b','#577044','#687f50'][i%3];
    clusters.add(x,y,z,rx,height*.50,rz,tint,i*.43);
    distant.add(x,y,z,rx,height*.50,rz,tint,i*.43);
    crownSites.push([x,z]);
  }
}

// The west wall meets a much lower roof. Here the class-6 surface joins
// points on the wing (54.6–55.6 m) directly to points on the pavilion deck
// (66 m), sometimes in less than 20 cm horizontally. Close those transition
// triangles at the low roof plane; the actual intervening surface is masonry.
export function beebeRoadRoof(survey){
  const v=survey.v.slice(),t=survey.t.slice(),lowered=new Map();
  for(let i=0;i<t.length;i+=3){
    const ids=t.slice(i,i+3),x=ids.reduce((s,j)=>s+v[j*3],0)/30;
    const z=ids.reduce((s,j)=>s+v[j*3+2],0)/30;
    if(x< -230.9||x> -224||z< -207.5||z> -194.5)continue;
    const heights=ids.map(j=>v[j*3+1]);
    if(Math.min(...heights)>570||Math.max(...heights)<630)continue;
    for(let k=0;k<3;k++){
      const j=ids[k];
      if(heights[k]<=570)continue;
      if(!lowered.has(j)){
        const east=v[j*3]/10,south=v[j*3+2]/10;
        lowered.set(j,v.length/3);
        v.push(Math.max(east,-226.70)*10,(55+.073*(south+202.5))*10,south*10);
      }
      t[i+k]=lowered.get(j);
    }
  }
  return {...survey,v,t};
}

export function beebeSash(f,t,y,w,h,batches){
  const {trim,plainWindows}=batches,half=w/2;
  f.rect(trim,t-half-.105,t+half+.105,y-.12,y+h+.12,pale,.072);
  f.rect(plainWindows,t-half,t+half,y,y+h,'#e3e7df',.091);
  f.rect(trim,t-half-.15,t+half+.15,y-.14,y-.035,sunlit,.118);
}

export function beebeWing(f,length,base,head,batches,end=false){
  const {bricks,trim}=batches;
  // A low return faces College Road below the higher main range. A brick
  // rebate and counter-band sit below each of its narrow sash openings.
  // Its west end (July 2017 panorama from the south-west) has one central
  // column of sash between quoined corners, under a shaped parapet crest.
  const bays=end?1:Math.max(1,Math.round(length/3.12)),tint='#835347';
  if(end)beebeEndCrest(f,length,head,batches);
  for(let k=0;k<bays;k++){
    const t=length*(k+.5)/bays,top=head(t);
    for(let y=46.12;y+1.87<top-.33;y+=3.4){
      beebeSash(f,t,y,.91,1.74,batches);
      if(y-base<1.25)continue;
      f.rect(bricks,t-.7,t+.7,y-.98,y-.30,tint,.037);
      f.rect(trim,t-.71,t+.71,y-.99,y-.93,'#a77869',.065);
      f.rect(trim,t-.70,t+.70,y-.37,y-.29,'#764b44',.07);
    }
  }
  f.rect(trim,0,length,46.01,46.13,'#c4bca9',.105);
  for(const y of [48.5,51.9])if(y<head(length/2)-.25)f.rect(bricks,0,length,y,y+.13,'#805449',.065);
}

function beebeEndCrest(f,length,head,{trim}){
  const mid=length/2,top=head(mid),start=46.13,course=.40;
  for(const [a,b,side] of [[0,.2,0],[length-.2,length,1]]){
    f.rect(trim,a,b,start,head(side?length-.1:.1)-.12,pale,.045);
    for(let j=0,y=start;y<head(side?length-.1:.1)-.3;j++,y=start+j*course){
      const l=side?(j%2?length-.62:length-.36):0,r=side?length:(j%2?.62:.36);
      f.rect(trim,l,r,y,y+course-.03,j%3===1?sunlit:pale,.05);
    }
  }
  // The crest: scrolled shoulders, a round medallion and a short finial.
  for(const side of [-1,1])trim.quad(f.at(mid+side*1.05,top-.35,.07),f.at(mid+side*.45,top-.35,.07),
    f.at(mid+side*.3,top+.25,.07),f.at(mid+side*.62,top+.05,.07),sunlit);
  f.rect(trim,mid-.3,mid+.3,top-.35,top+.4,pale,.065);
  const disc=(r,d,color)=>{for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
    trim.tri(f.at(mid,top-.02,d),f.at(mid+r*Math.cos(a),top-.02+r*Math.sin(a),d),f.at(mid+r*Math.cos(b),top-.02+r*Math.sin(b),d),color);}};
  disc(.24,.08,shade);disc(.15,.09,pale);
  f.rect(trim,mid-.07,mid+.07,top+.4,top+.95,pale,.07);
}

export function beebeTurret(x,z,px,pz,base,cap,along,dome,batches){
  const {bricks,trim}=batches,r=2.12;
  const angle=i=>(i+.5)*Math.PI/4;
  const ring=Array.from({length:8},(_,i)=>[x+r*Math.cos(angle(i)),z+r*Math.sin(angle(i))]);
  const belt=cap-3.42,cornice=cap-2.12;
  for(let i=0;i<8;i++){
    const [f,l]=along(ring[i],ring[(i+1)%8]),mid=l/2;
    f.rect(bricks,0,l,base,cornice+.20,brick);
    const [cx,,cz]=f.at(mid,0);
    if(Math.hypot(cx-px,cz-pz)<Math.hypot(x-px,z-pz)-.38)continue;
    // The alternating long and short returns wrap each outside corner.
    const start=45.02,course=.40;
    f.rect(trim,0,.19,start,belt,pale,.040);
    f.rect(trim,l-.19,l,start,belt,pale,.040);
    for(let j=0,y=start;y<belt-.005;j++,y=start+j*course){
      const left=(i+j)%2===0?0:l-.36;
      f.rect(trim,left,left+.36,y,Math.min(y+course-.022,belt),j%3===1?sunlit:pale,.045);
    }
    const span=Math.hypot(cx-px,cz-pz)-Math.hypot(x-px,z-pz);
    if(span>.68){
      for(let y=49.27;y+1.64<belt-.09;y+=3.42)beebeSash(f,mid,y,.56,1.64,batches);
    }
    // The diamond is dark red brick inside a narrow, buff diamond frame.
    const cy=(belt+cornice)/2,dx=mid*.66,dy=(cornice-belt)*.40;
    f.rect(trim,0,l,belt-.10,belt+.055,pale,.073);
    f.rect(trim,0,l,cornice-.075,cornice+.07,sunlit,.076);
    for(const [a,b] of [[0,.14],[l-.14,l]])f.rect(trim,a,b,belt,cornice,pale,.059);
    const lozenge=(sx,sy,d,color)=>trim.quad(f.at(mid-sx,cy,d),f.at(mid,cy-sy,d),f.at(mid+sx,cy,d),f.at(mid,cy+sy,d),color);
    lozenge(dx,dy,.064,'#c6ac8e');lozenge(dx-.07,dy-.07,.070,'#773f3b');
  }
  // The horizontal lip remains octagonal. The measured rounded copper top
  // gains a finer azimuth sampling than the masonry shaft. Radius profiles
  // follow the 2021 high returns at 67.3, 68.0, 68.4, 68.7 and 69.0 metres.
  dome(x,z,r,[[cornice,1.005],[cornice+.09,1.06],[cornice+.18,1.04],[cornice+.24,1.095],[cap-1.86,1.095]],
    [shade,pale,sunlit,pale],8);
  const domeProfile=[[cap-1.86,1.04],[cap-1.78,.98],[cap-1.24,.83],[cap-.84,.71],[cap-.55,.55],[cap-.29,.37],[cap-.13,.22],[cap,.10]];
  dome(x,z,r,domeProfile,['#79988b','#81a398','#88ab9d','#8fb1a2','#92b4a5','#99b9a9','#9fbcab'],24);
  // The historic and current views both show standing seams, a neck, two
  // tapered knops and a fine point above the crown. Finial height is estimated.
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6+Math.PI/8;
    const p=(i,ds)=>{const [y,k]=domeProfile[i],rr=r*k+.014,da=.025/Math.max(.24,rr);return [x+rr*Math.cos(a+ds*da),y+.012,z+rr*Math.sin(a+ds*da)];};
    for(let i=1;i<domeProfile.length;i++)trim.quad(p(i-1,-1),p(i-1,1),p(i,1),p(i,-1),'#6d9489');
  }
  dome(x,z,r,[[cap-.015,.105],[cap+.07,.095],[cap+.12,.044],[cap+.21,.095],[cap+.29,.07],[cap+.34,.031],[cap+.44,.060],[cap+.50,.024],[cap+.77,0]],
    ['#708d7f','#8ca99a','#758d7c','#a2b8a3','#759180','#8fa995','#6c897c','#607c72'],8);
}
