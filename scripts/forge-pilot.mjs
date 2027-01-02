import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {root,toolchain} from './forge.mjs';
// No external provider. A synthetic two-owner plan in a disposable clone of
// this project exercises the exact pinned runtime without replacing its DAG.
export async function pilot(source,{run}){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'devpilot-forge-'));
 const clone=path.join(tmp,'repo');
 const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 try{
  git(source,'clone','--local','--no-hardlinks',source,clone);git(clone,'config','user.name','Forge Fixture');git(clone,'config','user.email','fixture@example.invalid');
  const base=git(clone,'rev-parse','HEAD'),config=JSON.parse(fs.readFileSync(path.join(clone,'.forge/project.json')));
  config.baseSha=base;config.profile='feature';config.ownership={A:{allow:['docs/forge-pilot-a.txt'],deny:[]},B:{allow:['docs/forge-pilot-b.txt'],deny:[]}};
  const tasks=['A','B'].map(id=>({id,owner:id,title:'Synthetic '+id,dependsOn:[],minutes:1,acceptance:['fixture '+id]}));
  fs.writeFileSync(path.join(clone,'.forge/project.json'),JSON.stringify(config));fs.writeFileSync(path.join(clone,'.forge/plan.json'),JSON.stringify({version:1,id:'pilot-fixture',tasks}));
  git(clone,'add','.forge/project.json','.forge/plan.json');git(clone,'commit','-m','Synthetic pilot scope');
  const manifest={version:1,driver:'fixture',baseSha:git(clone,'rev-parse','HEAD'),taskIds:['A','B'],maxWorkers:2,maxCalls:6,maxTokens:100,maxMinutes:5,prepare:[[process.execPath,'-e',"const fs=require('node:fs');fs.mkdirSync('node_modules',{recursive:true});fs.writeFileSync('node_modules/.forge-pilot-prepared','ok')"]],checks:Object.fromEntries(tasks.map(t=>[t.id,[{criterion:t.acceptance[0],argv:[process.execPath,'-e',"const fs=require('node:fs');if(fs.readFileSync(process.argv[1],'utf8')!==process.argv[2]||fs.readFileSync('node_modules/.forge-pilot-prepared','utf8')!=='ok')process.exit(1)",'docs/forge-pilot-'+t.id.toLowerCase()+'.txt',t.id]}]]))};
  const ids=new Set();
  const driver={id:'fixture',async execute(r){
   assert(!ids.has(r.dispatchId));ids.add(r.dispatchId);
   assert.equal(r.task.ownership.allow.length,1);
   if(r.role==='DEV')fs.writeFileSync(path.join(r.cwd,r.task.ownership.allow[0]),r.task.id);
   return {sessionId:r.dispatchId,verdict:'PASS',inputTokens:1,outputTokens:1};
  }};
  const result=await run(clone,manifest,{authorized:true,driver});
  assert.equal(result.status,'complete');assert.equal(ids.size,6);
  assert.equal(git(clone,'show',result.integrationBranch+':docs/forge-pilot-a.txt'),'A');
  assert.equal(git(clone,'show',result.integrationBranch+':docs/forge-pilot-b.txt'),'B');
  assert.equal(git(clone,'rev-parse','HEAD'),manifest.baseSha);
  console.log('PASS: disposable DevPilot clone, two owners, six isolated fixture sessions, real exit checks, no provider calls');
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(process.argv[1]&&fs.realpathSync.native(process.argv[1])===fs.realpathSync.native(fileURLToPath(import.meta.url))){
 try{await pilot(root,await import(pathToFileURL(path.join(toolchain(),'runner/runtime.mjs')).href));}
 catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
}
