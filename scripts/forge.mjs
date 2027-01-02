import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
export const root=fileURLToPath(new URL('../',import.meta.url));
export function toolchain(){
 const pin=JSON.parse(fs.readFileSync(path.join(root,'.forge/toolchain.json'),'utf8'));
 if(!process.env.FORGE_SQUAD_HOME)throw Error('Set FORGE_SQUAD_HOME to the reviewed Forge Squad checkout at '+pin.commit);
 const home=fs.realpathSync.native(path.resolve(process.env.FORGE_SQUAD_HOME));
 const git=(...args)=>execFileSync('git',['-C',home,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:10000}).trim();
 if(git('rev-parse','HEAD')!==pin.commit||git('status','--porcelain','--untracked-files=no')!=='')throw Error('Forge toolchain mismatch or dirty checkout; use the pinned commit');
 return home;
}
if(process.argv[1]&&fs.realpathSync.native(process.argv[1])===fs.realpathSync.native(fileURLToPath(import.meta.url))){
 try{
  const result=spawnSync(process.execPath,[path.join(toolchain(),'bin/forge.mjs'),...process.argv.slice(2)],{cwd:root,stdio:'inherit',shell:false});
  process.exitCode=result.status??1;
 }catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
}
