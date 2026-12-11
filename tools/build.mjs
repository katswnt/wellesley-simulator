import './field-guide.mjs';
import {packMap} from './pack-map.mjs';
import {build,transform} from 'esbuild';
import {cp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {brotliCompressSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const src=path.join(root,'dist'),out=path.join(root,'build');
const mapSource=packMap(await readFile(path.join(src,'map-data.js'),'utf8'));
const mapVersion=createHash('sha256').update(mapSource).digest('hex').slice(0,12);
// Images and fonts ship in a folder named for a hash of their contents, so they can be cached
// for a year: any change to one of them gives the folder a new name. A folder, not a name per
// file, because some image names are put together at run time.
const assetHash=createHash('sha256');
// Folders inside (the recorded sounds) are walked too; a file's name is its path within assets/.
async function hashAssets(dir,within=''){
  for(const entry of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
    if(entry.isDirectory())await hashAssets(path.join(dir,entry.name),within+entry.name+'/');
    else assetHash.update(within+entry.name).update(await readFile(path.join(dir,entry.name)));
  }
}
await hashAssets(path.join(src,'assets'));
const assetDir='assets-'+assetHash.digest('hex').slice(0,10);
// Rewrites local references only: a quote, bracket or equals sign, then an optional ./ or ../
const stamp=text=>text.replace(/(['"`(=]\s*(?:\.\.?\/)*)assets\//g,'$1'+assetDir+'/');
await rm(out,{force:true,recursive:true});
await mkdir(out);
const result=await build({
  absWorkingDir:root,entryPoints:['dist/app.js','dist/analytics.js'],outdir:'build/bundles',bundle:true,splitting:true,
  entryNames:'[name]-[hash]',chunkNames:'[name]-[hash]',format:'esm',target:'es2022',minify:true,metafile:true,
  plugins:[{name:'downloadable-map',setup(b){
    b.onResolve({filter:/^\.\/map-data\.js$/},()=>({path:'../map-data.js?v='+mapVersion,external:true}));
  }},{name:'hashed-assets',setup(b){
    b.onLoad({filter:/[\\/]dist[\\/][^\\/]+\.js$/},async args=>({contents:stamp(await readFile(args.path,'utf8')),loader:'js'}));
  }}]
});
const outputs=result.metafile.outputs;
const entryFor=source=>Object.keys(outputs).find(file=>outputs[file].entryPoint===source);
const entry=entryFor('dist/app.js');
const analytics=path.join(root,entryFor('dist/analytics.js'));
function withAnalytics(html,page){
  const script=path.relative(path.dirname(page),analytics).split(path.sep).join('/');
  return html.replace('</head>',`<script type="module" src="${script}"></script></head>`);
}
// Phones using the Canvas map must be able to walk before downloading any 3D code.
const walkBundles=new Set([entry,entryFor('dist/walk-map.js'),entryFor('dist/hoop-map.js'),entryFor('dist/minimap.js')]);
for(const file of walkBundles){
  const bundle=outputs[file];
  if(!bundle)throw new Error('Missing walking-map build entry');
  if('dist/vendor/three.module.min.js' in bundle.inputs)throw new Error('The Canvas walk imports Three.js via '+file);
  for(const dep of bundle.imports){
    if(!dep.external && dep.kind==='import-statement')walkBundles.add(dep.path);
  }
}
for(const name of ['robots.txt','sitemap.xml','field-guide','vendor/THREE-LICENSE.txt','vendor/OBSCENITY-LICENSE.md']){
  await cp(path.join(src,name),path.join(out,name),{recursive:true});
}
await cp(path.join(src,'assets'),path.join(out,assetDir),{recursive:true});
// Link previews name this one image by a fixed address, so it also keeps its plain path.
await mkdir(path.join(out,'assets'));
await cp(path.join(src,'assets','title-campus.webp'),path.join(out,'assets','title-campus.webp'));
for(const file of await readdir(path.join(out,'field-guide'),{recursive:true,withFileTypes:true})){
  if(!file.isFile()||!file.name.endsWith('.html'))continue;
  const page=path.join(file.parentPath,file.name);
  await writeFile(page,withAnalytics(stamp(await readFile(page,'utf8')),page));
}
await writeFile(path.join(out,'map-data.js'),mapSource);
const html=stamp(await readFile(path.join(src,'index.html'),'utf8')).replace('./app.js','./'+path.relative(out,path.join(root,entry)));
const home=path.join(out,'index.html');
await writeFile(home,withAnalytics(html,home));
const css=await transform(stamp(await readFile(path.join(src,'styles.css'),'utf8')),{loader:'css',minify:true});
// A stray brace does not stop a browser or esbuild: both skip the rule after it and carry on. The build stops instead.
if(css.warnings.length)throw new Error('styles.css: '+css.warnings.map(w=>w.text+' at line '+w.location?.line).join('; '));
await writeFile(path.join(out,'styles.css'),css.code);
const {headers}=JSON.parse(await readFile(path.join(root,'vercel.json'),'utf8'));
const policies=headers[0].headers.map(({key,value})=>'  '+key+': '+value).join('\n');
await writeFile(path.join(out,'_headers'),'/*\n'+policies+'\n/bundles/*\n  Cache-Control: public, max-age=31536000, immutable\n/'+assetDir+'/*\n  Cache-Control: public, max-age=31536000, immutable\n');
let bytes=0,raw=0,count=0;
for(const file of await readdir(out,{recursive:true,withFileTypes:true})){
  if(!file.isFile() || file.name==='_headers')continue;
  const data=await readFile(path.join(file.parentPath,file.name));raw+=data.length;count++;
  bytes+=(/\.(html|js|css|txt|svg|xml)$/.test(file.name)?brotliCompressSync(data):data).length;
}
console.log(`Production output: ${count} files, ${raw} raw bytes, ${bytes} bytes with Brotli for text (entire distribution).`);
