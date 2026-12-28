# Worker 1 — Infra & persistência (T12, T11)
Leia AGENTS.md e docs/{SPEC,CONTRACTS,SECURITY,TASKS,ACCEPTANCE}. Trabalhe exclusivamente nos paths W1. 
1. T12 primeiro: migration serializada compatível com schema antigo, inbox/outbox/índices, config validada com defaults fail-closed. Preserve db/init exports e publique contratos cedo; teste migration duas vezes e dados legados. Quarentena para tasks sem dono.
2. T11: validar versão realmente instalada do SDK, lockfile, npm ci, tsconfig e scripts test/typecheck que descobrem tests; Dockerfile/Compose com health, loopback, volumes, env específica por serviço, API antes do worker, sem docker socket. Não desabilite sandbox. Se W3 recomendar overlay, só você edita após revisar endpoints e versão. Não usar latest não validado.
3. Rode config -q, build/up/ps/health se Docker existir. Teste restart/persistência, documente evidência A01/A03. Se Docker não disponível, registre BLOCKED e não declare build.
Entrega: SHA, arquivos, comandos/saídas, contratos DB/config entregues, testes e blockers. Sem modificar api/worker. 
