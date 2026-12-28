# Contratos congelados v1
JSON UTF-8; erro {error:{code,message},requestId}, sem stack. UUID v4, UTC ISO. Admin Bearer só localhost; webhook credencial distinta. Rotas legadas mantidas, novos payloads abaixo são alvo.
## API
| Método | Entrada | Sucesso |
|---|---|---|
| GET /health | — | 200 {ok:true}, 503 se DB/Redis indisponíveis |
| POST /chat | {session,message,projectId?} | 200 ChatResult |
| POST /tasks | {session,projectId,prompt,acceptance,eventId?} | 201 Task |
| POST /tasks/:id/approve | {session} | 202 {id,status:"queued"} |
| GET /tasks/:id?session=... | — | 200 Task |
| POST /webhooks/whatsapp | payload provider | 202 {accepted:true} |

401 sem credencial, 400 inválido, 403 fora allowlist/dono, 404 desconhecido, 409 estado inválido, 429 limite, 503 provider indisponível. Identidade local vem do token, não do payload. WhatsApp vem do evento validado do provider. Comandos /task PROJETO DESCRIÇÃO, /approve UUID, /status UUID; demais chat. Proposta nunca aprova; LLM não recebe ferramenta de aprovação. Resposta ≤4000 chars, prompt ≤12000, logs ≤12000, IDs ≤100. ACK evento duplicado sem ação; registrar inbox/dedup antes de trabalho pago. 
## Ports
Tipos canônicos em contracts/types.ts. W2 exporta chat e taskService.create/approve/get + dispatcher; W3 implementa ReadPort e ChannelPort + route; W4 executorPort e processJob. W1 exporta db/init/config. W2 registra módulo W3, supervisor integra. Mock/live mesmos ports. 
## Banco
messages: id, session, role, content, created_at; index(session,id).
inbox: channel,event_id,session,actor_id,status,payload_hash,created_at; PK(channel,event_id); sem raw payload.
tasks: id,session,actor_id,channel,project_id,prompt,acceptance jsonb,status,approved_at,result,error_code,created_at,updated_at,started_at; CHECK status.
outbox: task_id PK/FK,created_at,published_at. Aprovação CAS pending→queued e insert outbox em uma transação. Dispatcher publica jobId=taskId, depois marca; crash replay não duplica execução. Não remover jobs antes de reconciliação. Worker CAS queued→running exige approved_at. Timeout failed; stale running só marcar EXECUTION_UNCERTAIN após confirmar job inativo, sem auto-rerun. Migração conserva legado ou põe tarefas antigas em quarentena não aprovável; sem DROP automático.
## Config
PROJECTS_JSON mapa allowlist, snapshotPath relativo a /workspace, validar realpath e symlink escape. OWNER_ID, WHATSAPP_GROUP_ID, WHATSAPP_OWNER_ID. MODE=mock|live; live falha sem credencial do provider habilitado; CODEX_ENABLED=false default. GITHUB_TOKEN/VERCEL_TOKEN apenas API; CODEX_API_KEY worker. TIMEOUT_MS=300000, MAX_ACTIVE_JOBS=1; 20 requisições/min/sessão, máximo 1 chamada modelo/evento (nova intenção explícita para mais). Não repassar secrets DB ao subprocesso.
