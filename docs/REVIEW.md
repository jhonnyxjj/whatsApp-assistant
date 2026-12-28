# Revisão do starter e validação do pacote
## Alterações feitas
- Preservado código original exceto correções direcionadas: worker não chama Thread.close() inexistente no SDK 0.180.0; chave dedicada explícita e env mínima para subprocesso, web search desabilitada e AbortSignal 5min. API health consulta DB e Redis e retorna 503 se falhar; logger redige cabeçalhos de autorização. Não é prova de isolamento real do sandbox.
- Dockerfile usa npm ci com package-lock.json (lock gerado a partir das dependências existentes). Copia contexto filtrado para incluir contratos/skills/testes futuros. .dockerignore exclui workspace, .env, Git, node_modules e logs.
- Compose: healthcheck API, worker espera API saudável (evita corrida de init normal no startup), DB health inclui database, porta DEV_PORT configurável mas sempre loopback, grace period worker, volumes e restrições anteriores preservadas. Não adicionamos serviço WhatsApp sem validar imagem e parâmetros. W1/W3 devem entregar overlay opcional.
- Config TypeScript strict e script validate:plan; 11 tarefas, 4 workers, 16 critérios. Quatro skills autorais. 
## Evidência local (ambiente Node 24, npm 11)
- npm view @openai/codex-sdk@0.180.0 version: PASS (0.180.0).
- npm install --package-lock-only --ignore-scripts: PASS.
- npm ci: PASS, 92 pacotes instalados. Avisos de depreciação transitiva e scripts opcionais de instalação (npm 11); W1 verifica no build Linux.
- npm run typecheck: PASS após correção do Thread.close (antes FAIL).
- npm run validate:plan: PASS, 11 tarefas, DAG sem ciclo e arquivos obrigatórios.
- Parse YAML + invariantes estáticas service count, loopback, ausência de socket/privileged, dependência worker→API: PASS.
- Docker Compose config/build/up: BLOCKED, Docker não instalado aqui. Testes funcionais DB/Redis/API/Codex: NÃO EXECUTADOS. npm test do starter ainda não tem suíte; W1 define runner e workers escrevem testes. Integrações externas/skills externas: NÃO IMPLEMENTADAS.
## Pendências críticas do código legado
A API não associa tasks a sessão/dono, aprovação e enqueue não atômicos, não tem outbox/recuperação, dedup, limites por sessão ou fake. Worker ainda não valida por projeto/realpath e não possui garantias testadas de isolamento; nunca habilitar live antes A09/A16. Não rodar com chaves de produção. O healthcheck valida DB/Redis, não readiness Codex. O SDK fixado é da geração exec/JSONL: versão futura pode exigir lifecycle diferente.
## Checklist inicial W1
1. Docker Desktop Linux, compose v2, registry acessível. Copiar .env.example e preencher apenas credenciais planejadas. Config -q, build, up, health. Se falhar registrar stderr redigido.
2. Verificar lockfile no Docker e scripts opcionais; não use upgrade em massa. Rodar typecheck, runner de testes real.
3. Registrar estado/limites do DB e workers; não considerar A01 aprovado até executar build real.
