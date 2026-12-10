// Local design loop: build, serve the preview, and rebuild + restart on source changes.
import {spawn} from 'node:child_process';
import fs from 'node:fs';

const args=process.argv.slice(2);
let child=null,building=false,queued=false,timer=null;

const run=(cmd,cmdArgs)=>new Promise(resolve=>{
  const p=spawn(cmd,cmdArgs,{stdio:'inherit'});
  p.on('exit',code=>resolve(code));
});

const startPreview=()=>{
  child=spawn(process.execPath,['scripts/preview.mjs',...args],{stdio:'inherit'});
};
const stopPreview=()=>new Promise(resolve=>{
  if(!child||child.exitCode!==null)return resolve();
  child.once('exit',()=>resolve());
  child.kill();
});

const rebuild=async()=>{
  if(building){queued=true;return}
  building=true;
  const code=await run(process.execPath,['build.mjs']);
  if(code===0){await stopPreview();startPreview()}
  else console.error('Build failed; keeping the previous preview running.');
  building=false;
  if(queued){queued=false;rebuild()}
};

const watch=dir=>fs.watch(dir,{recursive:true},()=>{
  clearTimeout(timer);timer=setTimeout(rebuild,150);
});

const code=await run(process.execPath,['build.mjs']);
if(code!==0)process.exit(code);
startPreview();
['src','public','themes'].forEach(d=>{try{watch(d)}catch{}});
// Reload when local voice keys change.
try{fs.watch('.',(event,file)=>{if(file==='.dev.vars'){clearTimeout(timer);timer=setTimeout(rebuild,150)}})}catch{}
const shutdown=async()=>{await stopPreview();process.exit(0)};
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
