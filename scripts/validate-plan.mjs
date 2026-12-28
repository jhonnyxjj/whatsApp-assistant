import fs from 'node:fs';
import assert from 'node:assert/strict';
const tasks = JSON.parse(fs.readFileSync(new URL('../tasks.json', import.meta.url))).tasks;
const byId = new Map(tasks.map(t => [t.id,t]));
assert.equal(byId.size,tasks.length);
const seen=new Set(), active=new Set();
function visit(id) {
 assert(byId.has(id), 'Dependência desconhecida: '+id);
 assert(!active.has(id), 'Ciclo: '+id);
 if(seen.has(id)) return;
 active.add(id);
 const t=byId.get(id);
 assert(['S','W1','W2','W3','W4'].includes(t.owner));
 assert(t.minutes>0);
 for(const dep of t.dependsOn) visit(dep);
 active.delete(id); seen.add(id);
}
for(const t of tasks) visit(t.id);
assert.equal(seen.size,tasks.length);
for(const f of ['AGENTS.md','docs/SPEC.md','docs/ARCHITECTURE.md','docs/CONTRACTS.md','docs/SECURITY.md','docs/TASKS.md','docs/ACCEPTANCE.md','docs/SKILLS.md','contracts/types.ts','prompts/SUPERVISOR.md','prompts/W1-INFRA.md','prompts/W2-CORE.md','prompts/W3-INTEGRATIONS.md','prompts/W4-EXECUTION.md','compose.yaml','Dockerfile','.env.example']) assert(fs.statSync(new URL('../'+f,import.meta.url)).size>0, f);
console.log('PASS: '+tasks.length+' tasks, DAG acíclico; arquivos obrigatórios presentes.');
