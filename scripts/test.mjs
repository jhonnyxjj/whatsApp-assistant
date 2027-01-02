import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
export function discover(dir){
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>{
  const f=path.join(dir,e.name);
  return e.isDirectory()?discover(f):e.isFile()&&e.name.endsWith('.test.ts')?[f]:[];
 });
}
const tests=[...discover(path.join(root,'src')),...discover(path.join(root,'tests'))];
if(!tests.length){console.error('No TypeScript tests discovered');process.exitCode=1;}
else{
 const result=spawnSync(process.execPath,['--import','tsx','--test',...tests],{cwd:root,stdio:'inherit',shell:false});
 process.exitCode=result.status??1;
}
