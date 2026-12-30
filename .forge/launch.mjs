#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const home=path.dirname(fileURLToPath(import.meta.url));
export function prompt(adapter){
 const known=['codex','octo','orca','generic','claude'];
 if(!adapter){const config=path.join(home,'integration.json');adapter=fs.existsSync(config)?JSON.parse(fs.readFileSync(config,'utf8')).adapter:'generic';}
 if(!known.includes(adapter)||!fs.existsSync(path.join(home,'adapters',adapter+'.md')))throw Error('Adapter not installed or unsupported');
 return `Atue como supervisor ForgeSquad. Leia AGENTS.md, .forge/templates/AGENTS.md, .forge/core/workflow.md, .forge/roles/supervisor.md, .forge/project.json, .forge/plan.json e .forge/adapters/${adapter}.md. Leia os documentos do produto. Audite git status, worktrees, commits e evidências locais. Se já houver estado use resume; reconcilie trabalho concluído sem repetir tarefas. Confirme escopo, DAG, ownership e orçamento, apresente ao operador e aguarde aprovação explícita antes de iniciar execução. Só então coordene tarefas elegíveis com o adaptador ${adapter}, seguindo gates QA e REVIEW independentes por SHA. Use o estado Forge como fonte de verdade; nunca edite-o manualmente. Se faltar capacidade no host, bloqueie ou use sessões manuais autorizadas. Sem merge remoto, deploy, produção ou retry pago sem autorização separada.`;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length>3)throw Error('usage: node .forge/launch.mjs [adapter]');console.log(prompt(process.argv[2]));}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1;}
}
