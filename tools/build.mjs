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
await rm(out,{force:true,recursive:true});
await mkdir(out);
const result=await build({
  absWorkingDir:root,entryPoints:['dist/app.js'],outdir:'build/bundles',bundle:true,splitting:true,
  entryNames:'[name]-[hash]',chunkNames:'[name]-[hash]',format:'esm',target:'es2022',minify:true,metafile:true,
  plugins:[{name:'downloadable-map',setup(b){
    b.onResolve({filter:/^\.\/map-data\.js$/},()=>({path:'../map-data.js?v='+mapVersion,external:true}));
  }}]
});
const outputs=result.metafile.outputs;
const entryFor=source=>Object.keys(outputs).find(file=>outputs[file].entryPoint===source);
const entry=entryFor('dist/app.js');
// Phones using the Canvas map must be able to walk before downloading any 3D code.
const walkBundles=new Set([entry,entryFor('dist/walk-map.js'),entryFor('dist/minimap.js'),entryFor('dist/circuit.js')]);
for(const file of walkBundles){
  const bundle=outputs[file];
  if(!bundle)throw new Error('Missing walking-map build entry');
  if('dist/vendor/three.module.min.js' in bundle.inputs)throw new Error('The Canvas walk imports Three.js via '+file);
  for(const dep of bundle.imports){
    if(!dep.external && dep.kind==='import-statement')walkBundles.add(dep.path);
  }
}
for(const name of ['assets','robots.txt','sitemap.xml','field-guide','vendor/THREE-LICENSE.txt','online/online.css']){
  await cp(path.join(src,name),path.join(out,name),{recursive:true});
}
await writeFile(path.join(out,'map-data.js'),mapSource);
const html=(await readFile(path.join(src,'index.html'),'utf8')).replace('./app.js','./'+path.relative(out,path.join(root,entry)));
await writeFile(path.join(out,'index.html'),html);
const css=await transform(await readFile(path.join(src,'styles.css'),'utf8'),{loader:'css',minify:true});
await writeFile(path.join(out,'styles.css'),css.code);
const {headers}=JSON.parse(await readFile(path.join(root,'vercel.json'),'utf8'));
const policies=headers[0].headers.map(({key,value})=>'  '+key+': '+value).join('\n');
await writeFile(path.join(out,'_headers'),'/*\n'+policies+'\n/bundles/*\n  Cache-Control: public, max-age=31536000, immutable\n');
let bytes=0,raw=0,count=0;
for(const file of await readdir(out,{recursive:true,withFileTypes:true})){
  if(!file.isFile() || file.name==='_headers')continue;
  const data=await readFile(path.join(file.parentPath,file.name));raw+=data.length;count++;
  bytes+=(/\.(html|js|css|txt|svg|xml)$/.test(file.name)?brotliCompressSync(data):data).length;
}
console.log(`Production output: ${count} files, ${raw} raw bytes, ${bytes} bytes with Brotli for text (entire distribution).`);
if(bytes>2_960_000)throw new Error('Release exceeds the reference build transfer size');
