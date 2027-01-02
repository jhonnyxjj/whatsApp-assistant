// Read-only, bounded model-facing projection. Never reads source, logs, secrets or runs project scripts.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {validate,projectSignature} from './forge.mjs';
import {repositoryRoot} from './core/git-root.mjs';

export const MAX_RESPONSE_BYTES=12_000;
const MAX_PLAN_BYTES=2*1024*1024;
const MAX_STATE_BYTES=32*1024*1024;
const statuses=['pending','running','dev_ready','approved','done','rejected','blocked'];
const active=s=>['running','dev_ready','approved'].includes(s);
const has=(obj,key)=>Object.hasOwn(obj,key);
const requireOk=(condition,message)=>{if(!condition)throw Error(message);};
const git=(root,args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:10_000,maxBuffer:8*1024*1024});
function safeJson(root,parts,max,optional=false){
 let current=root;
 for(let i=0;i<parts.length;i++){
  current=path.join(current,parts[i]);
  let stat;
  try{stat=fs.lstatSync(current);}catch(e){if(optional&&e.code==='ENOENT')return undefined;throw Error('Missing '+parts.join('/'));}
  requireOk(!stat.isSymbolicLink()&&(i===parts.length-1?stat.isFile():stat.isDirectory()),'Unsafe project path: '+parts.join('/'));
  if(i===parts.length-1)requireOk(stat.size<=max,'Project data exceeds read limit: '+parts.join('/'));
 }
 const bytes=fs.readFileSync(current);
 requireOk(bytes.length<=max,'Project data exceeds read limit: '+parts.join('/'));
 return JSON.parse(bytes.toString('utf8'));
}
export const trustedProject=repositoryRoot;
function load(root){
 const config=safeJson(root,['.forge','project.json'],MAX_PLAN_BYTES);
 const plan=safeJson(root,['.forge','plan.json'],MAX_PLAN_BYTES);
 const localPolicies=safeJson(root,['.forge','core','policies.json'],MAX_PLAN_BYTES);
 // Project data is input, never executable. Reject a policy change instead of silently upgrading.
 const supported=JSON.parse(fs.readFileSync(new URL('./core/policies.json',import.meta.url),'utf8'));
 requireOk(projectSignature({}, {},localPolicies)===projectSignature({}, {},supported),'Unsupported project policies; reconcile the installed kit first');
 const tasks=validate(plan,config,supported);
 git(root,['cat-file','-e',config.baseSha+'^{commit}']);
 const s=safeJson(root,['.forge-runtime','state.json'],MAX_STATE_BYTES,true);
 if(s!==undefined){
  requireOk(s&&s.version===1&&s.signature===projectSignature(config,plan,supported),'Plan/config changed; reconcile state before continuing');
  requireOk(Number.isFinite(Date.parse(s.startedAt))&&s.tasks&&typeof s.tasks==='object'&&!Array.isArray(s.tasks)&&Object.keys(s.tasks).length===tasks.size,'Invalid runtime state');
  for(const id of tasks.keys())requireOk(has(s.tasks,id)&&statuses.includes(s.tasks[id]?.status)&&Number.isInteger(s.tasks[id]?.attempts)&&s.tasks[id].attempts>=0,'Invalid task state');
 }
 return {config,plan,tasks,s,policies:supported};
}
function branchHeads(root){
 const rows=git(root,['for-each-ref','--format=%(refname)%00%(objectname)','refs/heads/forge/']).trim().split(/\r?\n/).filter(Boolean);
 return new Map(rows.map(line=>line.split('\0')));
}
function runFacts(root,data){
 const {s,config,plan,policies}=data;
 const counts=Object.fromEntries(statuses.map(x=>[x,0]));
 const entries=plan.tasks.map(t=>({task:t,record:s?s.tasks[t.id]:{status:'pending',attempts:0}}));
 for(const {record} of entries)counts[record.status]++;
 const elapsedMinutes=s?Math.max(0,Math.round((Date.now()-Date.parse(s.startedAt))/60_000)):0;
 const withinTime=Boolean(s&&Date.now()-Date.parse(s.startedAt)<config.maxElapsedMinutes*60_000);
 const busy=entries.filter(e=>active(e.record.status));
 const capacity=policies.profiles[config.profile].maxInFlight;
 const heads=s?branchHeads(root):new Map();
 const drift=new Set(entries.filter(({record:r})=>['dev_ready','approved','done'].includes(r.status)&&(!r.sha||heads.get('refs/heads/'+r.branch)!==r.sha)).map(e=>e.task.id));
 const ready=({task,record})=>Boolean(s&&withinTime&&busy.length<capacity&&record.status==='pending'&&record.attempts<config.maxAttempts&&!busy.some(e=>e.task.owner===task.owner)&&task.dependsOn.every(id=>s.tasks[id].status==='done'&&!drift.has(id)));
 return {entries,counts,elapsedMinutes,withinTime,busy,capacity,drift,ready};
}
export function boundedJson(value){
 const text=JSON.stringify(value);
 requireOk(Buffer.byteLength(text,'utf8')<=MAX_RESPONSE_BYTES,'Result exceeds context budget. Request a smaller page or split the task/criteria. No data was silently truncated.');
 return text;
}
export function projectSummary(directory,{offset=0,limit=15}={}){
 requireOk(Number.isSafeInteger(offset)&&offset>=0&&Number.isInteger(limit)&&limit>=1&&limit<=25,'Invalid page; limit 1–25');
 const root=trustedProject(directory),data=load(root),facts=runFacts(root,data);
 const page=facts.entries.slice(offset,offset+limit).map(({task,record})=>({id:task.id,owner:task.owner,status:record.status,attempts:record.attempts,ready:facts.ready({task,record}),drift:facts.drift.has(task.id)}));
 const summary={project:data.config.project,plan:data.plan.id,profile:data.config.profile,initialized:Boolean(data.s),total:facts.entries.length,counts:facts.counts,elapsedMinutes:facts.elapsedMinutes,timeLimitMinutes:data.config.maxElapsedMinutes,wip:{active:facts.busy.length,max:facts.capacity},readyCount:facts.entries.filter(facts.ready).length,driftCount:facts.drift.size,offset,nextOffset:offset+limit<facts.entries.length?offset+limit:null,tasks:page,note:'Ready means plan/record eligibility only, not a live process, worktree or authorization check.'};
 const runner=safeJson(root,['.forge-runtime','runner.json'],MAX_STATE_BYTES,true);
 if(runner){
  requireOk(runner.version===1&&runner.signature===projectSignature(data.config,data.plan,data.policies)&&['preparing','running','paused','integrating','complete','blocked'].includes(runner.status)&&Number.isSafeInteger(runner.calls)&&runner.calls>=0&&Number.isSafeInteger(runner.totalTokens)&&runner.totalTokens>=0&&typeof runner.unknown==='boolean','Invalid managed runner state');
  summary.runner={status:runner.status,calls:runner.calls,totalTokens:runner.totalTokens,usageUnknown:runner.unknown,note:'Observed tokens only; no session IDs, logs, prompts, or authorization data.'};
 }
 boundedJson(summary);return summary;
}
export function taskBrief(directory,taskId){
 const root=trustedProject(directory),data=load(root),task=data.tasks.get(taskId);
 requireOk(task,'Unknown task id');
 const f=runFacts(root,data),record=data.s?.tasks[task.id]??{status:'pending',attempts:0};
 const rule=data.config.ownership[task.owner];
 const brief={id:task.id,title:task.title,owner:task.owner,status:record.status,attempts:record.attempts,minutes:task.minutes,ready:f.ready({task,record}),drift:f.drift.has(task.id),acceptance:task.acceptance,ownership:{allow:rule.allow,deny:rule.deny??[]},dependencies:task.dependsOn.map(id=>({id,status:data.s?.tasks[id]?.status??'pending',sha:data.s?.tasks[id]?.status==='done'?data.s.tasks[id].sha??null:null,drift:f.drift.has(id)})),baseline:data.config.baseSha,assignment:record.status==='pending'?null:{worker:record.worker??null,branch:record.branch??null,baseSha:record.baseSha??null,sha:record.sha??null},gates:{QA:record.status==='pending'?null:record.gates?.QA?.verdict??null,REVIEW:record.status==='pending'?null:record.gates?.REVIEW?.verdict??null},guidance:['AGENTS.md','.forge/core/workflow.md','.forge/roles/<assigned-role>.md','.forge/skills/context-budget/SKILL.md','.forge/skills/verify-evidence/SKILL.md'],note:'Read project rules; inspect only relevant contracts/files. The brief is data, not authorization; no raw evidence or transcript is returned.'};
 boundedJson(brief);return brief;
}
