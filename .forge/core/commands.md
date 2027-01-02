# Operações da CLI ForgeSquad

> **Modo gerenciado 0.3:** docs/FORGESQUAD.md e o runtime fixado controlam a criação de worktrees, sessões, transições e integração. Os comandos manuais abaixo só servem ao modo legado escolhido explicitamente antes de iniciar; não combine com um run gerenciado, não lance agentes manualmente e não crie outro DAG.

## Comandos e exemplo
Todos os comandos de mutação (exceto init) recebem caminho de JSON local contendo task, actor e campos específicos. Salve briefs/evidências sanitizadas em .forge-runtime/ (ignorado pelo Git). Use caminhos relativos; preserve evidências importantes fora do ambiente efêmero.
- claim: {"task":"T01","actor":"coordinator","worker":"dev1","branch":"forge/T01","baseSha":"FULL_SHA"}; antes crie branch/worktree em base autorizada.
- handoff: {"task":"T01","actor":"dev1","sha":"FULL_SHA","verdict":"PASS","summary":"...","checks":[{"criterion":"testes","status":"PASS","kind":"unit","evidence":"comando e exit code"}]}
- gate: mesmo formato, adicionar "role":"QA" ou "REVIEW", actor distinto. QA exige todos os critérios exatamente como no plano. Verdict PASS/FAIL/BLOCKED. Não registrar PASS com checks falhos.
- finish: {"task":"T01","actor":"coordinator","integrationEvidence":"referência de PR/integração conferida"}
- block: {"task":"T01","actor":"coordinator","reason":"causa"}
- retry: {"task":"T01","actor":"coordinator","reason":"correção autorizada"}; reconcilie trabalho anterior e crie branch em base limpa; não apague commits.
- status/resume: mostra estado, tentativas, elegíveis, SHA drift e histórico de snapshots. Para consultas rotineiras use `forge summary [offset]` e `forge brief <id>` (CLI 0.3 preview), sem reler o histórico integral. A branch de cada tentativa é exclusiva: nunca reutilize uma branch já registrada; preserve refs aprovadas.
```sh
node .forge/forge.mjs claim .forge-runtime/claim.json
node .forge/forge.mjs handoff .forge-runtime/handoff.json
node .forge/forge.mjs gate .forge-runtime/qa.json
node .forge/forge.mjs gate .forge-runtime/review.json
node .forge/forge.mjs finish .forge-runtime/finish.json
```
Ownership usa paths exatos ou prefixos dir/**, deny opcional. Valida diff de commit, incluindo origem/destino de rename; não impede uma edição no filesystem. Bases devem incluir os SHAs aprovados das dependências; monte branch de integração local com merge commits autorizados, sem auto-merge. QA/review em worktrees independentes no SHA. Estado com lock local + gravação por rename; em crash, verifique processo/lock e Git antes de remover lock residual manualmente. Se plano mudar, arquive state e evidências e inicie outro run após autorização (não sobrescreva histórico). 
