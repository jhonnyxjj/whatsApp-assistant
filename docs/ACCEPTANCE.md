# Aceite
Registre PASS/FAIL/BLOCKED, SHA, comando, timestamp e evidência redigida. Não inferir execução por leitura. Fake não comprova live.
| ID | Critério | Prova |
|---|---|---|
| A01 | Compose e lockfile válidos; build, serviços prontos | config -q, build, ps, health |
| A02 | API protegida | token ausente/inválido 401; health sem segredo |
| A03 | Chat e memória persistem | 2 mensagens, restart, consulta |
| A04 | Proposta pending não executa; aprovação explícita | fila vazia antes; 202 depois |
| A05 | Aprovação e entrega duplicadas não duplicam job | 2 chamadas concorrentes, contador 1 |
| A06 | Webhook fake rejeita grupo/ator inválido/fromMe e dedup | fixtures, contador 1 |
| A07 | Dados maliciosos não ampliam permissão; sem tokens em logs | negativos, diff/log scan |
| A08 | Outro dono/sessão não aprova; LLM não tem aprovação | 403 e policy tests |
| A09 | Worker snapshot RO, traversal negado, timeout, env mínima | tentativa escrita/hash, teste env |
| A10 | Crash commit/enqueue recuperável; timeout failed; redelivery sem rerun | falha injetada, dispatcher replay |
| A11 | Resultado fake volta à sessão certa | e2e /status e API |
| A12 | requestId/taskId/duração/usage disponível, taxa limitada | logs redigidos, 429 |
| A13 | WhatsApp real grupo autorizado recebe resposta/status | mensagem real consentida |
| A14 | GitHub real somente leitura projeto permitido | metadata/issue ref, repo negado |
| A15 | Vercel real consulta deployment/log | ref/evento, sem deploy |
| A16 | OpenAI e Codex reais diagnóstico RO, resultado no canal | usage, IDs, hash antes/depois, evidência |

A09 fake testa lógica, não sandbox real; A16 valida RO real. G0 freeze/build baseline; G1 tests/typecheck branches e ownership; G2 integração em ordem W1 W2 W4 W3; G3 smoke fake A01–A12; G4 live A13–A16 após consentimento e orçamento. Sem credenciais = BLOCKED. 
~~~sh
node scripts/validate-plan.mjs
docker compose config -q
docker compose build
docker compose up -d --wait
docker compose ps
curl -fsS http://localhost:8080/health
docker compose run --rm --no-deps api npm test
docker compose logs --tail=100 api worker
~~~
W1 define descoberta de testes. Não publicar compose config expandido nem logs brutos. Registrar docs/RESULTS.md ao final. Não usar -v em down para preservar histórico. 
