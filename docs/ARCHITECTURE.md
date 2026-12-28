# Arquitetura alvo v0.2
OpenClaw inspira gateway persistente, adaptadores, sessões e ferramentas com políticas; não é dependência. Monólito modular + worker. TypeScript, Fastify, OpenAI Responses, PostgreSQL, BullMQ, Codex SDK.
~~~mermaid
flowchart LR
 WA[WhatsApp] --> AD[Adaptador opcional]
 LOCAL[API local] --> G[Gateway]
 AD --> G
 G --> POL[Política e sessão]
 POL --> CORE[Supervisor e skills]
 CORE --> OA[OpenAI]
 CORE --> EXT[GitHub / Vercel RO]
 POL --> DB[(Postgres)]
 DB --> D[Outbox dispatcher]
 D --> Q[(Redis BullMQ)]
 Q --> W[Codex worker RO]
 W --> SNAP[Snapshot RO]
 W --> DB
 G --> AD
~~~
- Gateway valida identidade, normaliza evento, aplica limites e guarda sessão. Supervisor consulta fontes autorizadas, propõe tarefas mas não aprova.
- DB fonte de verdade: aprovação e outbox na mesma transação. Redis transporte, jobId=taskId. CAS queued→running exige aprovação; 1 execução, falhas terminais, sem rerun pago incerto. Migração serializada.
- Worker só leitura, snapshot escolhido por allowlist e realpath. Código e logs não confiáveis. Subprocesso com env mínima, sandbox RO, sem network para tools; serviço precisa conectar ao modelo. Sem credenciais DB no subprocesso.
- Evolution adapter experimental: texto, grupo e remetente allowlisted, dedup por evento, ignora mensagens próprias. Gateway não público; autorização explícita. Fake implementa mesmos ports.
- GitHub/Vercel via fetch nativo, endpoints fixos, tokens read-only, truncamento e evidência. Sem URL arbitrária, sem tokens no contexto.
- Contexto: últimas 12 mensagens + teto de bytes, skills por intenção. Sem vetor, novos serviços ou compressão externa até medir.
- Compose: DB/Redis sem portas host, API localhost, volumes persistentes, worker sem docker.sock. Docker não é sandbox multi-tenant. Opcionais só após validação.
## Estado atual
src/ mantém starter (API Responses, SQL simples, fila, worker RO). Contratos novos são alvo, não implementados. Compose revisado no pacote; W1 gera lockfile e valida build/test; W3 integra provider e pede overlay a W1. Não existe WhatsApp funcional no starter. Consulte STARTER-ARCHITECTURE.md e SOURCES.md.
