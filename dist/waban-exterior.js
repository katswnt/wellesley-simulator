// Wellesley Historical Commission, March 2017, 756 Washington Street.
// The four-sided survey envelope supports the original measured roof.
import {addSurveyWalls,addSurveyRoof,surveyEaves} from './survey-roof.js';

export function addWabanHouse(b,hAt,{trim,roofs,plainWindows}){
  const {poly,roofSurvey:survey}=b;
  const floor=Math.min(...poly.map(p=>hAt(...p))),eave=surveyEaves(survey);
  addSurveyWalls(trim,trim,survey,floor-.35,'#e8dfc7','#ece6d9');
  addSurveyRoof(roofs,survey,'#767975');
  for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],len=Math.hypot(u-x,v-z);
    const tx=(u-x)/len,tz=(v-z)/len;
    const p=(t,y,d)=>[x+tx*t+tz*d,y,z+tz*t-tx*d];
    const draw=(batch,l,r,y0,y1,tone,d)=>batch.quad(p(l,y0,d),p(r,y0,d),p(r,y1,d),p(l,y1,d),tone);
    const top=t=>{const [xx,,zz]=p(t,0,0);return eave(xx,zz,floor+6);};
    // Clip siding to each short strip so gable slopes remain visible.
    const spans=Math.ceil(len/2);
    for(let s=0;s<spans;s++){
      const l=len*s/spans,r=len*(s+1)/spans,limit=Math.min(top(l),top(r));
      for(let y=floor+.27;y<limit-.16;y+=.23)draw(trim,l,r,y,y+.011,'#c3bda9',.014);
    }
    for(const t of [len*.19,len*.49,len*.79]){
      for(const y of [floor+1.0,floor+3.84]){
        if(y+1.45>top(t)-.2)continue;
        for(const side of [-1,1])draw(trim,t+side*.69-.17,t+side*.69+.17,y,y+1.40,'#36483c',.052);
        draw(plainWindows,t-.49,t+.49,y,y+1.45,'#f9f8eb',.072);
      }
    }
    if(i===2){
      const mid=len*.74;
      draw(trim,mid-.65,mid+.65,floor+.05,floor+2.27,'#eadfca',.09);
      draw(trim,mid-.51,mid+.51,floor+.05,floor+2.11,'#443f32',.11);
      const front=1.29,half=1.25,y=floor+2.5;
      trim.quad(p(mid-half,y,0),p(mid+half,y,0),p(mid+half,y-.17,front),p(mid-half,y-.17,front),'#666c61');
      for(const off of [-1,1])draw(trim,mid+off*half-.07,mid+off*half+.07,floor,y-.16,'#eee7d4',front);
    }
    if(i===2){
      // The two-story bay turns the corner nearest the front lawn.
      const mid=len*.30,cap=floor+5.51;
      const outline=[[-1.67,0],[-1.16,.71],[1.16,.71],[1.67,0]];
      for(let j=1;j<outline.length;j++){
        const [l,dl]=outline[j-1],[r,dr]=outline[j];
        const pt=(t,y,off=0)=>p(mid+l+(r-l)*t,y,dl+(dr-dl)*t+.036+off);
        trim.quad(pt(0,floor),pt(1,floor),pt(1,cap),pt(0,cap),'#eee4ce');
        for(const y of [floor+.94,floor+3.62]){
          plainWindows.quad(pt(.13,y,.025),pt(.87,y,.025),pt(.87,y+1.39,.025),pt(.13,y+1.39,.025),'#f4f2e6');
        }
        trim.quad(pt(0,cap-.12,.04),pt(1,cap-.12,.04),pt(1,cap+.03,.04),pt(0,cap+.03,.04),'#ede9de');
        trim.tri(pt(0,cap+.03),pt(1,cap+.03),p(mid,cap+.36,-.08),'#697068');
      }
    }
    if(i===3||i===2){
      for(const [n,t] of [len*.17,len*.30,len*.42,len*.57].entries()){
        const [xx,,zz]=p(t,0,1.36),y=hAt(xx,zz),r=1.36+.23*(n%2);
        const ring=(factor,height)=>Array.from({length:9},(_,j)=>{
          const a=2*Math.PI*j/9;return p(t+factor*r*Math.cos(a),y+height+.06*Math.cos(2*a+n),1.36+factor*.8*Math.sin(a));
        });
        const low=ring(.69,.17),middle=ring(1,.62),high=ring(.61,1.06+.09*(n%2)),crown=p(t,y+1.18+.09*(n%2),1.36);
        for(let j=0;j<9;j++){
          const k=(j+1)%9,c=j%3?'#536e45':'#5b7849';
          trim.quad(low[j],low[k],middle[k],middle[j],c);
          trim.quad(middle[j],middle[k],high[k],high[j],c);
          trim.tri(high[j],high[k],crown,'#65824f');
        }
      }
    }
  }
}
