# Segurança MVP
| Ameaça | Controle | Aceite |
|---|---|---|
| Prompt injection | dados externos não confiáveis; política independente do modelo; tools schema/allowlist | A07/A08 |
| Outro grupo/ator | allowlist dupla, fromMe ignorado, dedup | A06/A13 |
| Aprovação falsa | UUID exato, sessão/dono, CAS/outbox; sem tool de aprovação | A08 |
| Segredos | .env ignorado, escopo mínimo, redigir logs e headers; sem payload bruto | A07 |
| Código não confiável | snapshot RO sanitizado, realpath, sandbox RO, subprocesso env mínima, timeout | A09 |
| SSRF | endpoints fixos, proibir URL arbitrária | A07 |
| Custo/abuso | 1 job ativo, timeout, sem retry pago, limites taxa/tamanho | A10/A12 |
| Crash/duplicação | outbox, jobId, CAS, falhar fechado | A05/A10 |

Número secundário e grupo consentido; validar política do WhatsApp e limitações Baileys. Se bloquear, usar fake/localhost; sem contornar. Não coletar outros chats nem dados de clientes do Barber Manager. GitHub fine-grained read-only Contents/Issues/Metadata, repo permitido; Vercel menor escopo possível, se não restringível usar mock. Nenhum token de produção no executor. 
Portas loopback, sem publicação DB/Redis, sem docker.sock/privileged/danger-full-access, sem montagem host ampla. Worker tem DB/Redis, mas não repassar ao subprocesso; validar isolamento de tools, senão bloquear live. Docker não é proteção suficiente por si só. Sem escrita P0. Credenciais só .env local, nunca mensagens/QR públicos, rotacionar se expostas. 
Retenção sugerida 30 dias mensagens, 7 dias logs; remoção manual documentada; sem apagar volumes sem autorização. Redigir IDs/logs antes do LinkedIn. APIs possuem custo; usage real apenas quando retornado.
