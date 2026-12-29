# Retomar DevPilot com ForgeSquad
## Antes de começar
1. Revise o PR de migração. Merge é decisão de Jonathan; não sobrescreva branch ou alterações locais de um sprint anterior. Se houver worktrees/commits, inventarie git status, refs, worktree list e resultados antes de repetir tarefas.
2. Na raiz atualizada do DevPilot, Node 20+ e Git:
   ```sh
   node .forge/forge.mjs doctor
   node .forge/forge.mjs validate
   node scripts/validate-plan.mjs
   ```
   doctor confirma plano e baseline, não Docker, credenciais nem integrações.
3. Configure .env local segundo README e docs/SECURITY.md. Nunca publique valores. CODEX_ENABLED=false; não execute o WhatsApp real. No ambiente Docker local:
   ```sh
   docker compose config -q
   docker compose up --build -d --wait
   docker compose ps
   ```
   Se falhar, registre bloqueio. Docker não foi executado na migração.
4. Abra Codex na raiz do repo. Envie a mensagem: "Assuma Supervisor ForgeSquad. Leia AGENTS.md, docs/FORGESQUAD.md, .forge/core/workflow.md e docs/SPEC.md, CONTRACTS.md, SECURITY.md, TASKS.md, ACCEPTANCE.md. Faça auditoria read-only de estado e worktrees. Reconcilie tarefas já realizadas com SHA/evidência; apresente plano e orçamento de até 12h, sem iniciar implementação até eu autorizar."
5. Após sua autorização explícita, coordenador executa:
   ```sh
   node .forge/forge.mjs init --authorized
   node .forge/forge.mjs status
   ```
   Se já existir state use resume, não init. O baseSha em project.json aponta para o commit pré-migração; o primeiro worktree deve partir do HEAD atualizado após o merge do PR, nunca do commit anterior à instalação.
## Execução
Supervisor e coordenador são papéis distintos, podem ser fases da sessão principal. Selecionar até quatro workstreams paralelos após T00: W1 infra, W2 core, W3 integrações, W4 executor. Tarefas do mesmo owner são serializadas. Cada tarefa tem commit/branch forge/Txx, worktree exclusiva, e brief com path/contrato/aceite. Coordenador usa as operações de .forge/forge.mjs (veja .forge/core/commands.md). Antes do claim, criar worktree em base que contém commits aprovados de todos os pré-requisitos; para múltiplos pais, merge local autorizado em integração temporária, sem merge remoto. Não apagar branches necessárias aos gates e dependências.
QA e REVIEW distintos do autor e coordenador; use sessões separadas se subagentes não disponíveis. O DevPilot não precisa de API key para o toolkit. Worker do aplicativo continua limitado a um job RO; não confundir com os agentes de desenvolvimento.
T50 reúne os commits e roda integração global na ordem W1→W2→W4→W3. Divergências devem ser resolvidas pelo owner, não por alteração arbitrária de outro worker. T60 depende de novo consentimento e orçamento para live; se bloqueado, entregue somente resultados reais de P0-local G3 e deixe G4 pendente. Não declare MVP integral.
## Retomar após interrupção
```sh
node .forge/forge.mjs resume
git worktree list
git status --short
```
Se houver SHA drift, interrompa gates e reconcilie; não reexecute job pago automaticamente. Confira estado Git efetivo, evidências e tarefas locais não commitadas. A CLI não executa agentes: Codex coordenador deve delegar ou você abre as sessões.
## Compatibilidade
docs/TASKS.md e tasks.json originais preservados; .forge/plan.json mantém IDs, donos, dependências e critérios acrescentados. Ownership .forge/project.json representa mesmos domínios, com caminhos específicos para Compose e smoke; mudança de paths exige autorização e nova configuração. Prompts antigos são referência, não bootstrap. As regras do produto prevalecem sobre convenções genéricas.

## ForgeSquad v0.2: escolher a sessão e continuar
O kit já está instalado neste repositório: não rode o init de instalação e não copie o plano exemplo.
Após atualizar/revisar a branch, na raiz do checkout:
```sh
node .forge/forge.mjs doctor
node .forge/forge.mjs validate
node scripts/validate-plan.mjs
node .forge/launch.mjs codex
# ou
node .forge/launch.mjs octo
# ou
node .forge/launch.mjs orca
```
Cole a saída do launcher na sessão líder escolhida; depois indique "Continue as tarefas pendentes, respeitando o ForgeSquad". O supervisor deve reconciliar tarefas e evidências anteriores, mostrar escopo/orçamento e obter autorização explícita antes de execução. O launcher apenas imprime instruções. Se houver estado local, use resume; não reinicialize. Codex, Octo e Orca requerem capacidade de execução autorizada, com fallback manual. Leia os respectivos adaptadores; Octo MCP e Orca CLI não foram executados ao vivo nesta migração. Preserve os 11 IDs originais, owners, dependências, critérios, A01–A16 e CODEX_ENABLED=false até aceite live.
