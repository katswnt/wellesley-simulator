// Keep the editable geography as JSON. The production module expands these
// reversible number columns and local differences once, before its first use.
const treeScales=[10,10,10,10,10,1,10,100,10,10];
const quantizes=(value,scale)=>Number.isFinite(value)&&
  Math.abs(Math.round(value*scale))<=2**50&&Math.round(value*scale)/scale===value;
const signed=(value,encoded)=>Object.is(value,-0)?null:encoded;
function differences(values,stride){
  return values.map((n,i)=>signed(n,n-(values[i-stride]??0)));
}

function packTrees(rows){
  const columns=treeScales.map(()=>[]),other=[];
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    if(row.length!==treeScales.length||!row.every((n,j)=>quantizes(n,treeScales[j]))){
      other.push([i,row]);continue;
    }
    for(let j=0;j<row.length;j++)columns[j].push(signed(row[j],Math.round(row[j]*treeScales[j])));
  }
  return columns[0].length?{columns,other}:rows;
}

function packPoints(points){
  if(!points.length||!points.every(p=>p.length===2))return points;
  const scale=[1,10,100,1000,10000].find(s=>points.every(p=>quantizes(p[0],s)&&quantizes(p[1],s)));
  if(!scale)return points;
  const packed=[scale];
  for(let axis=0;axis<2;axis++){
    let last=0;
    for(const p of points){
      const value=p[axis],q=Math.round(value*scale);
      packed.push(signed(value,q-last));last=q;
    }
  }
  return packed;
}

function mapLines(geo,transform){
  for(const b of geo.buildings){
    if(b.poly)b.poly=transform(b.poly);
    if(b.holes)b.holes=b.holes.map(transform);
  }
  for(const p of geo.paths??[])p.points=transform(p.points);
  for(const entries of [geo.woods,geo.water,geo.greens]){
    for(const item of entries??[])item.poly=transform(item.poly);
  }
  if(geo.campus)geo.campus=transform(geo.campus);
}

// An interior DEM cell predicts its planar trend from three neighbours. Along
// each edge only the immediately preceding neighbour is available.
function predict(a,i,width){
  if(i%width===0)return i>=width?a[i-width]:0;
  return a[i-1]+(i>=width?a[i-width]-a[i-width-1]:0);
}

// A 2 m grid has 835,000 nodes, so each one is a single character: its difference from that
// trend in whole decimetres or centimetres, moved into the printable range and past the two
// characters a string has to escape. "!" marks a node whose difference does not fit (a wall, a
// quarry face, a signed zero); those are read in order from `other`.
function packHeights({heights,cols}){
  const scale=[10,100].find(s=>heights.every(v=>quantizes(v,s)));
  if(!scale)return heights;
  const a=heights.map(v=>Math.round(v*scale)),other=[],text=[];
  for(let i=0;i<a.length;i++){
    const d=a[i]-predict(a,i,cols);
    if(Math.abs(d)>45||Object.is(heights[i],-0)){text.push(33);other.push(signed(heights[i],d));}
    else text.push(d+(d>=12?81:80));
  }
  let joined='';
  for(let i=0;i<text.length;i+=8192)joined+=String.fromCharCode(...text.slice(i,i+8192));
  return {scale,text:joined,other};
}

function restore(geo,scales,mapLines,predict){
  function sum(encoded,previous){return encoded===null?-0:(encoded+previous||0);}
  for(const {roofSurvey:r} of geo.buildings){
    if(!r)continue;
    const packed=r.v,n=packed.length/3;
    r.v=new Array(packed.length);
    for(let j=0;j<3;j++){
      let last=0;
      for(let i=0;i<n;i++)r.v[3*i+j]=last=sum(packed[n*j+i],last);
    }
    let last=0;
    for(let i=0;i<r.t.length;i++)r.t[i]=last=sum(r.t[i],last);
  }
  const trees=geo.trees;
  if(trees?.columns){
    const {columns,other}=trees,total=columns[0].length+other.length;
    geo.trees=new Array(total);
    let extra=0,n=0;
    for(let i=0;i<total;i++){
      if(other[extra]?.[0]===i){geo.trees[i]=other[extra++][1];continue;}
      const row=new Array(scales.length);
      for(let j=0;j<row.length;j++){
        const v=columns[j][n];row[j]=v===null?-0:v/scales[j];
      }
      geo.trees[i]=row;n++;
    }
  }
  if(geo.dem?.heights?.text){
    const {scale,text,other}=geo.dem.heights,a=geo.dem.heights=new Array(text.length),cols=geo.dem.cols;
    for(let i=0,next=0;i<a.length;i++){
      const c=text.charCodeAt(i);
      a[i]=c===33?sum(other[next++],predict(a,i,cols)):c-(c>92?81:80)+predict(a,i,cols);
    }
    for(let i=0;i<a.length;i++)a[i]/=scale;
  }
  mapLines(geo,points=>{
    if(typeof points[0]!=='number')return points;
    const count=(points.length-1)/2,decoded=new Array(count),scale=points[0];
    let x=0,z=0;
    for(let i=0;i<count;i++){
      x=sum(points[1+i],x);z=sum(points[1+count+i],z);
      decoded[i]=[x/scale,z/scale];
    }
    return decoded;
  });
}

export function packMap(source){
  const declaration='export const geo = ',offset=source.indexOf(declaration);
  if(offset<0)throw new Error('Missing map database declaration');
  const geo=JSON.parse(source.slice(offset+declaration.length).trimEnd().replace(/;$/,''));
  for(const {roofSurvey:r} of geo.buildings){
    if(!r)continue;
    const ds=differences(r.v,3),n=ds.length/3;
    for(let j=0;j<3;j++)for(let i=0;i<n;i++)r.v[j*n+i]=ds[i*3+j];
    r.t=differences(r.t,1);
  }
  if(geo.trees)geo.trees=packTrees(geo.trees);
  if(geo.dem)geo.dem.heights=packHeights(geo.dem);
  mapLines(geo,packPoints);
  const json=JSON.stringify(geo,(_key,value)=>Object.is(value,-0)?JSON.rawJSON('-0'):value);
  return source.slice(0,offset)+declaration+'JSON.parse('+JSON.stringify(json)+');\n'+
    '('+restore.toString()+')(geo,'+JSON.stringify(treeScales)+','+mapLines.toString()+','+predict.toString()+');\n';
}
