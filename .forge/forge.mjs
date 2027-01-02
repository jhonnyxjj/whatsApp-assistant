#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {isMain} from './core/entrypoint.mjs';

const die = m => { throw new Error(m); };
const check = (v,m) => { if(!v) die(m); };
const json = p => JSON.parse(fs.readFileSync(p,'utf8'));
const digest = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const projectSignature = (config,plan,policies) => digest({config,plan,policies});
const id = x => typeof x==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/.test(x);
const str = x => typeof x==='string' && x.trim().length>0;
const shaOk = x => typeof x==='string' && /^[a-f0-9]{40}$/.test(x);
const safePath = x => typeof x==='string' && x.length>0 && !x.startsWith('/') && !x.includes('\\') && !x.includes(':') && !x.split('/').some(s=>!s||s==='.'||s==='..');
const patternOk = x => safePath(x) && (!x.includes('*') || (x.endsWith('/**') && !x.slice(0,-3).includes('*')));
const matches = (p,f) => p.endsWith('/**') ? f.startsWith(p.slice(0,-2)) : f===p;
const arr = (v, predicate) => Array.isArray(v) && v.every(predicate);
const unique = a => new Set(a).size===a.length;
const now = () => new Date().toISOString();
const active = t => ['running','dev_ready','approved'].includes(t.status);
export function validate(plan,config,policies){
 check(plan.version===1 && id(plan.id),'invalid plan id/version');
 check(id(config.project) && id(config.operator) && id(config.coordinator) && config.operator!==config.coordinator,'invalid project/operator');
 check(id(config.profile) && Object.hasOwn(policies.profiles,config.profile),'invalid profile');
 check(shaOk(config.baseSha),'baseSha must be full commit SHA');
 check(Number.isInteger(config.maxAttempts) && config.maxAttempts>0 && config.maxAttempts<=policies.maxAttempts,'invalid attempts');
 check(Number.isInteger(config.maxElapsedMinutes) && config.maxElapsedMinutes>0 && config.maxElapsedMinutes<=policies.maxElapsedMinutes,'invalid time budget');
 check(config.ownership && typeof config.ownership==='object','missing ownership');
 for(const [owner,rule] of Object.entries(config.ownership)){
  check(id(owner)&&arr(rule.allow,patternOk)&&rule.allow.length>0&&arr(rule.deny??[],patternOk),'invalid ownership '+owner);
 }
 check(Array.isArray(plan.tasks)&&plan.tasks.length>0,'empty plan');
 const map=new Map();
 for(const t of plan.tasks){
  check(id(t.id)&&!map.has(t.id),'duplicate/invalid task: '+t.id);
  check(Object.hasOwn(config.ownership,t.owner),'unknown owner: '+t.owner);
  check(str(t.title)&&arr(t.dependsOn,id)&&unique(t.dependsOn),'invalid task: '+t.id);
  check(arr(t.acceptance,str)&&t.acceptance.length&&unique(t.acceptance),'acceptance required: '+t.id);
  check(Number.isInteger(t.minutes)&&t.minutes>0,'estimate required: '+t.id);
  map.set(t.id,t);
 }
 const visiting=new Set(),done=new Set();
 function visit(k){check(map.has(k),'unknown prerequisite '+k);check(!visiting.has(k),'cycle at '+k);if(done.has(k))return;visiting.add(k);for(const d of map.get(k).dependsOn)visit(d);visiting.delete(k);done.add(k);}
 for(const k of map.keys())visit(k);
 return map;
}
export function ownersFor(config,f){
 check(safePath(f),'unsafe path: '+f);
 return Object.entries(config.ownership).filter(([,r])=>r.allow.some(p=>matches(p,f))&&!(r.deny??[]).some(p=>matches(p,f))).map(([k])=>k);
}
export function validateDiff(config,owner,files){
 for(const f of files){const owners=ownersFor(config,f);check(owners.length===1&&owners[0]===owner,'ownership violation '+f+' owners='+owners.join(','));}
}
const git=(root,args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
function head(root,branch){
 check(typeof branch==='string'&&/^forge\/[A-Za-z0-9][A-Za-z0-9._/-]{0,120}$/.test(branch)&&!branch.includes('..'),'branch must use forge/ prefix');
 return git(root,['rev-parse','--verify','refs/heads/'+branch+'^{commit}']).trim();
}
function verifyHead(root,task){
 check(head(root,task.branch)===task.sha,'branch HEAD drift; revalidate on new SHA');
}
function checkedDiff(root,config,owner,branch,sha,baseSha){
 check(shaOk(sha)&&head(root,branch)===sha,'SHA is not current branch HEAD');
 check(shaOk(baseSha),'invalid task base');
 git(root,['merge-base','--is-ancestor',config.baseSha,baseSha]);
 git(root,['merge-base','--is-ancestor',baseSha,sha]);
 // Include both source/destination paths for renames. Only committed changes are evaluated.
 const files=git(root,['diff','--name-only','-z','--no-renames',baseSha,sha,'--']).split('\0').filter(Boolean);
 validateDiff(config,owner,files);
 return files;
}
function readEvidence(input,acceptance,sha,mode){
 check(id(input.actor)&&input.sha===sha&&str(input.summary),'invalid evidence, actor or SHA');
 check(Array.isArray(input.checks)&&input.checks.length>0,'checks required');
 for(const c of input.checks)check(str(c.criterion)&&['PASS','FAIL','BLOCKED'].includes(c.status)&&str(c.evidence)&&['static','mock','live','unit','integration','e2e','review'].includes(c.kind),'invalid check');
 if(mode==='QA')for(const a of acceptance)check(input.checks.some(c=>c.criterion===a),'QA missing criterion: '+a);
 check(!input.checks.some(c=>c.status!=='PASS')||input.verdict!=='PASS','PASS with failing/blocked checks');
 check(['PASS','FAIL','BLOCKED'].includes(input.verdict),'invalid verdict');
 return {actor:input.actor,sha,summary:input.summary,checks:input.checks,verdict:input.verdict,at:now()};
}
export function main(argv,root=process.cwd(),{runtimeAuthority=false,input,log=console.log}={}){
 const [cmd='help',arg,extra]=argv;
 const home=path.join(root,'.forge'), runtime=path.join(root,'.forge-runtime');
 const file=path.join(runtime,'state.json'), lock=path.join(runtime,'lock');
 if(!['help','doctor','validate','status','resume'].includes(cmd)&&fs.existsSync(path.join(runtime,'runner.json'))&&!runtimeAuthority)die('managed run: use runner commands; manual state mutations are disabled');
 const policies=json(path.join(path.dirname(fileURLToPath(import.meta.url)),'core/policies.json'));
 if(cmd==='help'){log('doctor | validate | init | status | resume | claim <input.json> | handoff <input.json> | gate <input.json> | finish <input.json> | block <input.json> | retry <input.json>');return;}
 const config=json(path.join(home,'project.json')),plan=json(path.join(home,'plan.json')),map=validate(plan,config,policies);
 const signature=projectSignature(config,plan,policies);
 if(cmd==='validate'||cmd==='doctor'){
  git(root,['cat-file','-e',config.baseSha+'^{commit}']);
  log(JSON.stringify({status:'PASS',project:config.project,tasks:map.size,profile:config.profile,baseSha:config.baseSha,note:'static plan + Git baseline; not a build or sandbox check'}));return;
 }
 const read=()=>{const s=json(file);check(s.signature===signature,'plan/config changed: preserve state and explicitly start a new run');return s;};
 const eligible=s=>plan.tasks.filter(t=>s.tasks[t.id].status==='pending'&&t.dependsOn.every(d=>s.tasks[d].status==='done')).map(t=>t.id);
 if(cmd==='status'||cmd==='resume'){
  const s=read(); const drift=[];
  for(const [k,t] of Object.entries(s.tasks)){if(['dev_ready','approved','done'].includes(t.status)){try{verifyHead(root,t)}catch(e){drift.push({task:k,reason:e.message});}}}
  log(JSON.stringify({...s,eligible:eligible(s),drift,elapsedMinutes:Math.round((Date.now()-Date.parse(s.startedAt))/60000)},null,2));return;
 }
 fs.mkdirSync(runtime,{recursive:true});
 try{fs.mkdirSync(lock)}catch(e){die('runtime locked; inspect owner/process and recover manually: '+lock);}
 try{
  fs.writeFileSync(path.join(lock,'owner.json'),JSON.stringify({pid:process.pid,at:now()}));
  let s;
  if(cmd==='init'){
   check(arg==='--authorized'&&extra===undefined&&argv.length===2,'init requires explicit operator authorization: init --authorized');
   check(!fs.existsSync(file),'state already exists; use resume');
   git(root,['cat-file','-e',config.baseSha+'^{commit}']);
   s={version:1,signature,plan:plan.id,startedAt:now(),events:[],tasks:Object.fromEntries(plan.tasks.map(t=>[t.id,{status:'pending',attempts:0}]))};
  }else{
   s=read();
   check(arg&&extra===undefined,'expected one input JSON file');
   const x=input??json(path.resolve(root,arg)),t=map.get(x.task);check(t,'unknown task');
   const st=s.tasks[t.id];check(id(x.actor),'invalid actor');
   const coordinator=()=>check(x.actor===config.operator||x.actor===config.coordinator,'coordinator/operator required');
   if(cmd==='claim'){
    coordinator();check(st.status==='pending'&&eligible(s).includes(t.id),'task not eligible');
    check(Object.values(s.tasks).filter(active).length<policies.profiles[config.profile].maxInFlight,'WIP limit');
    check(st.attempts<config.maxAttempts,'attempt limit');
    check(Date.now()-Date.parse(s.startedAt)<config.maxElapsedMinutes*60000,'time budget exhausted');
    check(id(x.worker)&&x.worker!==config.operator&&x.worker!==config.coordinator,'invalid worker identity');
    check(!Object.values(s.tasks).some(y=>active(y)&&y.worker===x.worker),'worker busy');
    check(!plan.tasks.some(other=>other.owner===t.owner&&active(s.tasks[other.id])),'owner already active');
    // Explicit base must contain the approved commits of prerequisites.
    check(shaOk(x.baseSha),'claim needs full base SHA');
    git(root,['merge-base','--is-ancestor',config.baseSha,x.baseSha]);
    for(const dep of t.dependsOn){verifyHead(root,s.tasks[dep]);git(root,['merge-base','--is-ancestor',s.tasks[dep].sha,x.baseSha]);}
    check(typeof x.branch==='string'&&head(root,x.branch)===x.baseSha,'branch must exist at task base');
    // Keep approved refs and prior attempts immutable; each new attempt needs a fresh branch.
    check(!Object.values(s.tasks).some(y=>y.branch===x.branch)&&!s.events.some(e=>e.command==='claim'&&e.snapshot?.branch===x.branch),'branch already used; create a fresh branch');
    Object.assign(st,{status:'running',worker:x.worker,branch:x.branch,baseSha:x.baseSha,attempts:st.attempts+1,gates:{}});
    delete st.sha;delete st.blocker;delete st.dev;
   }else if(cmd==='handoff'){
    check(st.status==='running'&&x.actor===st.worker,'only assigned developer can hand off');
    const files=checkedDiff(root,config,t.owner,st.branch,x.sha,st.baseSha);
    const dev=readEvidence(x,t.acceptance,x.sha,'DEV');check(dev.verdict==='PASS','developer checks must pass');
    Object.assign(st,{status:'dev_ready',sha:x.sha,files,dev,gates:{}});
   }else if(cmd==='gate'){
    check(st.status==='dev_ready','not awaiting gates');verifyHead(root,st);
    check(['QA','REVIEW'].includes(x.role)&&x.actor!==st.worker&&x.actor!==config.coordinator&&x.actor!==config.operator,'gate must be independent');
    check(!st.gates[x.role],'role already decided');
    check(!Object.values(st.gates).some(g=>g.actor===x.actor),'QA and REVIEW must have distinct identities');
    const g=readEvidence(x,t.acceptance,st.sha,x.role);st.gates[x.role]=g;
    if(g.verdict==='FAIL') st.status='rejected';
    else if(g.verdict==='BLOCKED') st.status='blocked';
    else if(st.gates.QA?.verdict==='PASS'&&st.gates.REVIEW?.verdict==='PASS')st.status='approved';
   }else if(cmd==='finish'){
    coordinator();check(st.status==='approved','both gates required');verifyHead(root,st);
    check(str(x.integrationEvidence),'integration/PR evidence required');
    Object.assign(st,{status:'done',integrationEvidence:x.integrationEvidence});
   }else if(cmd==='block'){
    coordinator();check(active(st),'not active');check(str(x.reason),'block reason required');
    Object.assign(st,{status:'blocked',blocker:x.reason});
   }else if(cmd==='retry'){
    coordinator();check(['blocked','rejected'].includes(st.status),'not retryable');check(st.attempts<config.maxAttempts,'attempt limit; operator must replan');
    check(str(x.reason),'retry reason required');
    // Preserve evidence in event history. New claim starts with a clean base; existing changes are reconciled manually.
    st.status='pending';
   }else die('unknown command');
   s.events.push({at:now(),command:cmd,task:t.id,actor:x.actor,snapshot:structuredClone(st)});
  }
  const temp=file+'.'+process.pid+'.tmp';fs.writeFileSync(temp,JSON.stringify(s,null,2)+'\n',{flag:'wx'});fs.renameSync(temp,file);
  log(JSON.stringify({status:'PASS',command:cmd,eligible:eligible(s)}));
 }finally{fs.rmSync(lock,{recursive:true,force:true});}
}
if(isMain(import.meta.url)){
 try{main(process.argv.slice(2));}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
}
