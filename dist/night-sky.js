// How many stars the campus sky shows. A College class measured how bright the
// night sky is across the campus (sky-map.js keeps the median of their readings
// in each hundred-metre square). A brighter sky hides the fainter stars, and so
// do the moon and the last of the twilight.
import {skyMap} from './sky-map.js';

// Sky brightness at a map point, in magnitudes per square arcsecond (larger is
// darker): the measured squares within 300 m, the nearer the weightier, and the
// campus median where nobody measured.
export function skyBrightnessAt(x,z){
  const {west,north,cell,columns,rows,tenths,typical}=skyMap;
  const column=Math.floor((x-west)/cell),row=Math.floor((z-north)/cell);
  let sum=0,weight=0;
  for(let j=row-3;j<=row+3;j++)for(let i=column-3;i<=column+3;i++){
    if(i<0||i>=columns||j<0||j>=rows)continue;
    const value=tenths[j*columns+i];
    if(!value)continue;
    const distance=Math.hypot(west+(i+.5)*cell-x,north+(j+.5)*cell-z);
    if(distance>300)continue;
    const w=1/(distance*distance+50*50);
    sum+=w*value/10;weight+=w;
  }
  return weight?sum/weight:typical;
}
// The faintest star a dark-adapted eye picks out of a sky that bright.
export const limitingMagnitude=brightness=>7.93-5*Math.log10(10**(4.316-brightness/5)+1);
const light=brightness=>10**(-.4*brightness);
// The sky as the eye finds it once the moon and the twilight add their light.
// A full moon riding high makes a dark sky about as bright as this campus is
// without it. Twilight fades from the end of civil dusk to full night.
export function nightBrightness(brightness,{moon=null,sunAltitude=-90}={}){
  let total=light(brightness);
  if(moon&&moon.altitude>0)total+=light(18.2)*moon.fraction**2*Math.sqrt(Math.sin(moon.altitude*Math.PI/180));
  if(sunAltitude>-18)total+=light(13.5+(-6-sunAltitude)*.95);
  return -2.5*Math.log10(total);
}
// The share of the stars (down to magnitude 6.2, each magnitude holding about
// three times as many as the one before) that such a sky still shows.
const faintest=6.2;
export function starShare(brightness,conditions={}){
  if(conditions.overcast)return 0;
  const limit=limitingMagnitude(nightBrightness(brightness,conditions))-2.5*(conditions.clouds??0);
  return Math.min(1,10**(.51*(limit-faintest)));
}
