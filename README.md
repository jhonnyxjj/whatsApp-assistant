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

## Iniciar sprint — ForgeSquad
O workflow de engenharia agora usa ForgeSquad vendorizado em .forge/. Siga [docs/FORGESQUAD.md](docs/FORGESQUAD.md). O código da aplicação, contratos, DAG original, Docker, critérios e quatro workstreams não foram substituídos. Os prompts antigos permanecem apenas como referência de domínio. Nunca inicie live ou deploy sem autorização explícita. 
## Starter legado (não confundir com contrato alvo)
Rotas: /health, /chat com {session,message}, /tasks com {prompt}, /tasks/:id/approve sem body, /tasks/:id. Documentação original em docs/STARTER-README.md. Não habilite executor live legado: ainda não tem política de dono/sessão, outbox, timeout e env mínima. Worker W4 corrige. Não coloque snapshots sensíveis.
## Validação
Leia docs/REVIEW.md para mudanças e limites efetivamente verificadas. Docker não foi executado no ambiente de preparação. O ZIP não inclui .env, node_modules, tokens nem código do Barber Manager.

## Forge Squad 0.3 — piloto Session First
O kit de projeto está em .forge/; runtime separado fixado por commit em .forge/toolchain.json. Consulte [docs/FORGESQUAD.md](docs/FORGESQUAD.md), instale Node/Git no host e valide antes de autorizar. A integração não habilita o worker Codex do aplicativo, não usa credenciais e não inicia Docker. O W3 existente foi preservado; o MVP e live ainda não foram aprovados.
