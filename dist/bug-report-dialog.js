import {REPORT_LIMITS,cleanPosition} from './bug-report-shared.js';
import {buildReport,newSubmissionId,normalizeScreenshot,sendReport} from './bug-report.js';

const $=id=>document.getElementById(id);

// Wires the static #bugReport dialog. `onClosed` runs whenever the dialog closes, for any reason.
export function createBugReportDialog({onClosed}={}){
  const dialog=$('bugReport'),form=$('bugForm'),text=$('bugText'),count=$('bugCount'),file=$('bugShot');
  const shotStatus=$('bugShotStatus'),remove=$('bugShotRemove'),error=$('bugError'),send=$('bugSend'),done=$('bugDone');
  // A draft survives closing the dialog until it is sent; so does the spot it was written at.
  let current=null,draft=null,busy=false,shot=null,tickets=0,pending=0;
  const fresh=()=>({submissionId:newSubmissionId(),spot:null});
  const unavailable=()=>busy||pending!==0;

  function setError(problem,field){
    error.textContent=problem;
    text.removeAttribute('aria-invalid');file.removeAttribute('aria-invalid');
    if(problem&&field)field.setAttribute('aria-invalid','true');
  }
  function locationStatus(){
    const valid=Boolean(cleanPosition(current));
    const included=!draft?.omitPosition;
    $('bugPosition').textContent=included?'Includes the explorer’s saved spot and direction.':
      valid?'Sending without a spot.':'This spot is outside the mapped campus. You can send without a spot or describe the location below.';
    const moved=valid&&(!included||['x','z','yaw','facing','pitch'].some(k=>current[k]!==draft.spot[k]));
    $('bugMove').hidden=!moved;
    $('bugOmit').hidden=!included;
    $('bugMove').disabled=$('bugOmit').disabled=busy;
  }
  $('bugMove').onclick=()=>{draft.spot=current;draft.omitPosition=false;locationStatus();text.focus();};
  $('bugOmit').onclick=()=>{draft.omitPosition=true;locationStatus();text.focus();};
  function refresh(){
    if(draft)locationStatus();
    count.textContent=text.value.length+' of '+REPORT_LIMITS.descriptionMax+' characters';
    send.setAttribute('aria-disabled',String(unavailable()));
    send.textContent=busy?'Sending…':'Send report';
    form.setAttribute('aria-busy',String(busy));
    remove.hidden=!shot;
    $('bugClose').setAttribute('aria-disabled',String(busy));
    $('bugCancel').setAttribute('aria-disabled',String(busy));
  }
  function clearShot(){
    tickets++;pending=0;shot=null;file.value='';shotStatus.textContent='';
  }
  async function chooseShot(){
    const chosen=file.files?.[0];
    const ticket=pending=++tickets;
    shot=null;setError('');
    if(!chosen){pending=0;shotStatus.textContent='';refresh();return;}
    shotStatus.textContent='Preparing screenshot…';refresh();
    const result=await normalizeScreenshot(chosen);
    // A newer choice or a removal has replaced this one.
    if(ticket!==pending)return;
    pending=0;
    if(result.ok){
      shot=result;
      shotStatus.textContent='Screenshot ready: '+result.width+' × '+result.height+', about '+Math.max(1,Math.round(result.bytes/1000))+' KB.';
    }else{
      file.value='';shotStatus.textContent='';setError(result.message,file);
    }
    refresh();
  }
  file.onchange=chooseShot;
  remove.onclick=()=>{clearShot();setError('');refresh();file.focus();};
  text.addEventListener('input',()=>{if(error.textContent)setError('');refresh();});

  async function submit(event){
    event.preventDefault();
    if(unavailable())return;
    const description=text.value.trim();
    if(description.length<REPORT_LIMITS.descriptionMin){
      setError('Please describe the problem in at least '+REPORT_LIMITS.descriptionMin+' characters.',text);
      text.focus();return;
    }
    const report=buildReport({submissionId:draft.submissionId,description,mode:draft.spot.mode,position:draft.spot,omitPosition:draft.omitPosition,screenshot:shot});
    if(!report){setError('Remove the saved spot or use a current position before sending.');return;}
    busy=true;setError('');refresh();
    const result=await sendReport(report);
    busy=false;
    if(result.ok){
      // Only now, with the receipt in hand, is the report shown as received.
      draft=null;shot=null;text.value='';file.value='';shotStatus.textContent='';
      form.dataset.state='done';
      $('bugReceipt').textContent=result.receipt;
      refresh();done.focus();
    }else{
      // Everything typed or chosen stays exactly as it was, so pressing Send again retries it.
      setError(result.message);refresh();send.focus();
    }
  }
  form.onsubmit=submit;
  // The buttons are aria-disabled rather than disabled so keyboard focus is not lost mid-send.
  send.onclick=event=>{if(unavailable()){event.preventDefault();}};
  const close=()=>{if(!busy&&dialog.open)dialog.close();};
  $('bugClose').onclick=close;$('bugCancel').onclick=close;$('bugDoneClose').onclick=close;
  dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
  dialog.addEventListener('close',()=>onClosed?.());

  return {
    open(spot){
      if(dialog.open)return;
      if(form.dataset.state==='done'){form.dataset.state='';draft=null;}
      // A new report starts at the explorer's current spot; an unsent draft keeps the spot it began at.
      current=spot;
      if(!draft||(!text.value.trim()&&!shot&&!pending))draft={...fresh(),spot,omitPosition:!cleanPosition(spot)};
      setError('');refresh();
      dialog.showModal();
      text.focus();
    },
  };
}
