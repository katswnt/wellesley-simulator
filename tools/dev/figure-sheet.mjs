// Renders the explorer figure from several angles and poses on one sheet.
// Serve dist/ first, then: BASE=http://127.0.0.1:3000/ SET=a|b|c|d node tools/dev/figure-sheet.mjs out.png
// a: standing, walking, running. b: riding, swimming, jumping, hanging. c and d: six outfits, front and back.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
// SOFTWARE_GL=1 forces software rendering, for machines with no graphics card.
const browser = await chromium.launch({ args: process.env.SOFTWARE_GL ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] });
const page = await browser.newPage({ viewport: { width: 1500, height: 760 } });
const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
const html = `<body style="margin:0;background:#cfd8cf"><canvas id="c" width="1500" height="760"></canvas><script type="module">
import * as T from './vendor/three.module.min.js';
import {createFigure} from './explorer.js';
const r=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true});r.setClearColor(0xcfd8cf);r.setScissorTest(true);
const scene=new T.Scene();scene.add(new T.HemisphereLight(0xdfe9f5,0x6b6f55,1.5));const sun=new T.DirectionalLight(0xfff2dd,2.2);sun.position.set(3,6,4);scene.add(sun);
const ground=new T.Mesh(new T.CircleGeometry(3,32),new T.MeshLambertMaterial({color:0x8fa26a}));ground.rotation.x=-Math.PI/2;scene.add(ground);
const fig=createFigure({});scene.add(fig.root);
const views=new URLSearchParams(location.search).get('set')==='b'?[['ride',1.2,{riding:true,speed:5,crank:1}],['ride back',2.6,{riding:true,speed:5,crank:2.5}],['swim',1.6,{swimming:true,speed:1.5}],['tread',.5,{swimming:true,speed:0}],['jump',.8,{airborne:true,vy:4}],['ledge',2.6,{hold:'ledge'}]]:[['front',0,{}],['3/4',.7,{}],['side',Math.PI/2,{}],['back',Math.PI,{}],['walk',2.4,{speed:3.8}],['run',2.4,{speed:7.2}]];
const cam=new T.PerspectiveCamera(30,250/760,.1,50);
const looks=[{build:'feminine',season:'cold',hairStyle:'bob'},{build:'masculine',season:'cold',hairStyle:'short',coat:'#2f5d46',hat:'#2d2f36',legs:'#6b5a45',skin:'#8d5c3b',hair:'#15130f'},{build:'feminine',season:'warm',hairStyle:'long',coat:'#c9a227',legs:'#4a6a8a',shoes:'#f1ede4',hair:'#a5673a',skin:'#eecbb0'},{build:'masculine',season:'warm',hairStyle:'short',coat:'#7a2e2a',legs:'#1f2a44',shoes:'#1e1e22',skin:'#553222',hair:'#15130f',bag:'#3a3f4a'},{build:'feminine',season:'warm',hairStyle:'short',coat:'#5b4a7a',legs:'#c9b79a',hair:'#caa25c',skin:'#d3a078',pack:false},{build:'masculine',season:'cold',hairStyle:'long',coat:'#0f3d8c',hair:'#6b4428',skin:'#f6dfcf'}];
const set=new URLSearchParams(location.search).get('set');
if(set==='c'||set==='d')views.splice(0,6,...looks.map((look,i)=>[look,set==='c'?.6:(i%2?Math.PI-.5:Math.PI/2),{}]));
views.forEach(([name,yaw,state],i)=>{
  if(typeof name==='object')fig.wear({build:'feminine',season:'cold',hairStyle:'bob',coat:'#0f3d8c',hat:'#a64a31',hair:'#3a2a20',skin:'#d3a078',legs:'#39404d',shoes:'#4a3327',bag:'#b78d4c',pack:true,...name});
  for(let k=0;k<40;k++)fig.pose(1/60,state);
  const w=250,x=i*250;r.setViewport(x,0,w,760);r.setScissor(x,0,w,760);
  cam.position.set(Math.sin(yaw)*4.6,1.25,Math.cos(yaw)*4.6);cam.lookAt(0,.95,0);r.render(scene,cam);
});
window.done=true;
</script></body>`;
await page.route('**/avatar-sheet.html*', r => r.fulfill({ contentType: 'text/html', body: html }));
await page.goto(process.env.BASE + 'avatar-sheet.html?set=' + (process.env.SET || 'a'));
await page.waitForFunction(() => window.done, null, { timeout: 30000 }).catch(() => {});
await page.screenshot({ path: process.argv[2] });
console.log(JSON.stringify({ errors }));
await browser.close();
