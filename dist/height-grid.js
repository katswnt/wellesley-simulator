// A lighter view of the survey height grid for drawings that take in the whole map at once: the
// atlas relief, the 2D map's contours. Each node is the mean of the survey nodes around it, on
// the same frame, so contours come out smooth instead of following centimetre noise.
const views=new WeakMap();
export function coarseGrid(dem,spacing=10){
  if(!dem)return dem;
  const {cols,rows,step,heights}=dem;
  // The coarse nodes must land on the corners of the map, so the factor divides both sides.
  let factor=Math.max(1,Math.floor(spacing/step));
  while(factor>1&&((cols-1)%factor||(rows-1)%factor))factor--;
  if(factor===1)return dem;
  const cached=views.get(dem)?.[factor];
  if(cached)return cached;
  const w=(cols-1)/factor+1,h=(rows-1)/factor+1,out=new Float32Array(w*h),reach=factor>>1;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const left=Math.max(0,i*factor-reach),right=Math.min(cols-1,i*factor+reach);
    const top=Math.max(0,j*factor-reach),bottom=Math.min(rows-1,j*factor+reach);
    let sum=0;
    for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++)sum+=heights[z*cols+x];
    out[j*w+i]=sum/((right-left+1)*(bottom-top+1));
  }
  const view={x:dem.x,z:dem.z,step:step*factor,cols:w,rows:h,heights:out};
  views.set(dem,{...views.get(dem),[factor]:view});
  return view;
}
