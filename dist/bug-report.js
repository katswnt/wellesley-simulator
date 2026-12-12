import {REPORT_LIMITS,REPORT_ENDPOINT,RECEIPT_PATTERN,cleanPosition} from './bug-report-shared.js';

const IMAGE_TYPES=['image/png','image/jpeg','image/webp','image/gif'];
const message={
  type:'That file is not a picture this page can use. Choose a PNG, JPEG, WebP or GIF screenshot.',
  big:'That file is too large. Choose a screenshot under 25 MB.',
  empty:'That file is empty. Choose a different screenshot.',
  decode:'This browser could not read that picture. Try a PNG or JPEG screenshot instead.',
  heavy:'That screenshot is too detailed to shrink enough. Try a smaller or simpler one, or send the report without it.',
};

// Returns an error message for a file that should not even be tried, or null.
export function checkScreenshotFile(file){
  if(!file)return null;
  // Some Android pickers give no type; those are left to the decoder.
  if(file.type&&!IMAGE_TYPES.includes(file.type))return message.type;
  if(!file.size)return message.empty;
  if(file.size>REPORT_LIMITS.screenshotInputBytes)return message.big;
  return null;
}

// Scale to fit inside a square of `edge` pixels, never enlarging.
export function fitWithin(width,height,edge){
  const scale=Math.min(1,edge/Math.max(width,height));
  return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];
}

async function decode(file){
  if(typeof createImageBitmap==='function'){
    try{return await createImageBitmap(file,{imageOrientation:'from-image'});}catch{}
  }
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();
    image.decoding='async';image.src=url;
    await image.decode();
    return image;
  }finally{URL.revokeObjectURL(url);}
}
const toBlob=(canvas,quality)=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
function toBase64(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(',')[1]??'');
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// Redraws the picture as a JPEG no larger than the limits. A canvas copy carries no EXIF data,
// so the camera's location tags and device details are dropped along with the extra pixels.
export async function normalizeScreenshot(file){
  const problem=checkScreenshotFile(file);
  if(problem)return {ok:false,message:problem};
  let source;
  try{source=await decode(file);}catch{return {ok:false,message:message.decode};}
  const sourceWidth=source.naturalWidth||source.width,sourceHeight=source.naturalHeight||source.height;
  if(!sourceWidth||!sourceHeight)return {ok:false,message:message.decode};
  try{
    for(const edge of [REPORT_LIMITS.screenshotEdge,960,720,480]){
      const [width,height]=fitWithin(sourceWidth,sourceHeight,edge);
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d');
      if(!context)return {ok:false,message:message.decode};
      // JPEG has no transparency; a transparent screenshot would otherwise turn black.
      context.fillStyle='#fff';context.fillRect(0,0,width,height);
      context.drawImage(source,0,0,width,height);
      for(const quality of [.82,.68,.5]){
        const blob=await toBlob(canvas,quality);
        if(blob?.type==='image/jpeg'&&blob.size<=REPORT_LIMITS.screenshotBytes){
          return {ok:true,data:await toBase64(blob),bytes:blob.size,width,height,name:file.name||'screenshot'};
        }
      }
    }
    return {ok:false,message:message.heavy};
  }catch{return {ok:false,message:message.decode};}
  finally{source.close?.();}
}

export function newSubmissionId(){
  if(globalThis.crypto?.randomUUID)return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}

// The record sent to the server: what the person wrote, where the explorer was, and the optional picture.
// Nothing here identifies the person or the device.
export function buildReport({submissionId,description,mode,position,screenshot,omitPosition=false}){
  const spot=omitPosition?null:cleanPosition(position);
  if(!spot&&!omitPosition)return null;
  const report={version:1,submissionId,description:description.replace(/\r\n?/g,'\n').trim(),mode,position:spot};
  if(omitPosition)report.omitPosition=true;
  if(screenshot)report.screenshot={type:'image/jpeg',data:screenshot.data};
  return report;
}

const failures={
  400:'The report could not be accepted. Check the description and try again.',
  403:'This page is not allowed to send reports from here. Reload the simulator and try again.',
  413:'The report is too large. Remove the screenshot or shorten the description, then try again.',
  415:'The screenshot could not be accepted. Remove it or choose a different one, then try again.',
};
// The initial write returns 201; an identical retry returns 200 with the same
// receipt after the server has checked the existing private object.
export async function sendReport(report,{fetchImpl=globalThis.fetch,timeoutMs=20000}={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const response=await fetchImpl(REPORT_ENDPOINT,{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(report),
      signal:controller.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    });
    let data=null;
    try{data=await response.json();}catch{}
    if((response.status===201||response.status===200)&&typeof data?.receipt==='string'&&RECEIPT_PATTERN.test(data.receipt))return {ok:true,receipt:data.receipt};
    return {ok:false,status:response.status,message:failures[response.status]??'We could not confirm that your report was saved. Nothing has been lost: try sending it again.'};
  }catch{
    return {ok:false,status:0,message:'We could not confirm whether the report was saved. Check your connection and try again; the same report will keep one receipt.'};
  }finally{clearTimeout(timer);}
}
