# DevPilot — Sprint Kit v0.2
Base original preservada + plano de engenharia, contratos, prompts e Docker Compose revisado. Este pacote inicia o sprint, não o MVP concluído. Quatro containers: API, worker, PostgreSQL, Redis. WhatsApp/GitHub/Vercel e novos contratos são tarefas do sprint.

## Comece aqui (Windows)
Extraia, abra a pasta devpilot, instale/abra Docker Desktop com Linux containers. Crie .env:
~~~powershell
Copy-Item .env.example .env
~~~
Troque POSTGRES_PASSWORD e ADMIN_TOKEN por valores aleatórios; configure OPENAI_API_KEY e OPENAI_MODEL se quiser testar chat real do starter. API é cobrada à parte. Deixe CODEX_ENABLED=false até os testes de segurança. Não passe token para o Codex durante desenvolvimento.
~~~powershell
docker compose config -q
docker compose up --build -d --wait
docker compose ps
curl.exe -fsS http://localhost:8080/health
~~~
Se precisar mudar a porta, DEV_PORT (padrão 8080). Nenhum Node/npm no host necessário para execução. Docker Compose v2. Não publique a saída de config expandida (tem segredos). docker compose down preserva dados; não use -v sem intenção de apagar.

## Iniciar sprint
1. Leia docs/SPEC.md e docs/TASKS.md. Defina orçamento e freeze.
2. Inicialize Git (se necessário) e commit baseline, sem .env nem snapshot. Abra 4 worktrees conforme TASKS.md e sessões Codex.
3. Envie prompts/SUPERVISOR.md à sessão de integração, prompts/W1-INFRA.md, W2-CORE.md, W3-INTEGRATIONS.md, W4-EXECUTION.md às respectivas sessões.
4. Use docs/CONTRACTS.md + contracts/types.ts como fonte comum. Gate de integração em docs/ACCEPTANCE.md. DAG em tasks.json; validação com node scripts/validate-plan.mjs (ou dentro da imagem).
5. Skills autorais em .agents/skills; seleção externa em docs/SKILLS.md. Nenhuma externa instalada.
6. Ao final, docs/RESULTS.md com evidência A01–A16. Não declare live por mock.

## Starter legado (não confundir com contrato alvo)
Rotas: /health, /chat com {session,message}, /tasks com {prompt}, /tasks/:id/approve sem body, /tasks/:id. Documentação original em docs/STARTER-README.md. Não habilite executor live legado: ainda não tem política de dono/sessão, outbox, timeout e env mínima. Worker W4 corrige. Não coloque snapshots sensíveis.
## Validação
Leia docs/REVIEW.md para mudanças e limites efetivamente verificadas. Docker não foi executado no ambiente de preparação. O ZIP não inclui .env, node_modules, tokens nem código do Barber Manager.
