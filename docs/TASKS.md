# Plano de sprint
| ID | Dono | Depende | Entrega | Min |
|---|---|---|---|---:|
| T00 | S | — | freeze contratos e baseline | 45 |
| T11 | W1 | T00 | lockfile/build/health/env/test runner | 90 |
| T12 | W1 | T00 | migration/config/DB | 60 |
| T21 | W2 | T00 | política/chat/histórico/skills | 90 |
| T22 | W2 | T12,T21 | task/outbox/dispatcher/rotas | 90 |
| T31 | W3 | T00 | GitHub/Vercel RO + fakes | 90 |
| T32 | W3 | T21,T22 | WhatsApp dedup/commands/status | 120 |
| T41 | W4 | T00 | executor fake + Codex RO/timeout | 90 |
| T42 | W4 | T12,T41 | fila CAS/recovery/testes | 90 |
| T50 | S | T11,T22,T31,T32,T42 | integração | 90 |
| T60 | S | T50 | smoke e live autorizado | 90 |

Meta 8h, janela até 12h. W1 libera DB primeiro; W3 e W4 implementam ports mock independentemente. Estimativas não garantidas. P1 congelado; se live bloqueado, demonstrar P0-local e reportar bloqueio.
## Ownership único
| Dono | Paths de escrita |
|---|---|
| W1 | Dockerfile, compose*.yaml, .dockerignore, .gitignore, .env.example, package.json, package-lock.json, tsconfig.json, src/db.ts, src/config.ts, db/**, scripts/infra/**, tests/infra/** |
| W2 | src/api.ts, src/core/**, src/routes/local.ts, src/skills/**, skills/**, tests/core/** |
| W3 | src/integrations/**, src/routes/whatsapp.ts, tests/integrations/**, docs/PROVIDER-NOTES.md |
| W4 | src/worker.ts, src/execution/**, tests/execution/** |
| S | AGENTS.md, docs/** exceto PROVIDER-NOTES, contracts/**, prompts/**, .agents/**, scripts/validate-plan.mjs, scripts/smoke*, tests/e2e/**, README.md, tasks.json |

W3 solicita overlay Compose a W1, W2 solicita deps a W1. W2 registra rotas W3 em api.ts. Contratos congelados pelo supervisor; pedidos explicitam motivo e impacto. 
## DAG
~~~mermaid
flowchart TD
 T00 --> T11
 T00 --> T12
 T00 --> T21
 T00 --> T31
 T00 --> T41
 T12 --> T22
 T21 --> T22
 T21 --> T32
 T22 --> T32
 T12 --> T42
 T41 --> T42
 T11 --> T50
 T22 --> T50
 T31 --> T50
 T32 --> T50
 T42 --> T50
 T50 --> T60
~~~
## Worktrees
Inicialize Git se necessário, commit baseline; abra 4 sessões Codex, cada uma em worktree. No terminal do repo:
~~~sh
git worktree add -b sprint/w1-infra ../devpilot-w1 HEAD
git worktree add -b sprint/w2-core ../devpilot-w2 HEAD
git worktree add -b sprint/w3-integrations ../devpilot-w3 HEAD
git worktree add -b sprint/w4-execution ../devpilot-w4 HEAD
~~~
Compose por worktree com -p devpilot-wN e DEV_PORT distinto; preferir integração real central. Não copiar .env a todos. Integre W1→W2→W4→W3 em sprint/integration, não main. Supervisor resolve wiring e revisão. Cada checkpoint 60–90min: SHA, arquivos, testes, blockers e Axx. Após duas tentativas sem progresso, escalar. 
