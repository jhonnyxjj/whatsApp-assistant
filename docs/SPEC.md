# Especificação v1 — sprint DevPilot
## Resultado demonstrável
Jonathan envia texto ao grupo privado autorizado, recebe diagnóstico/plano, cria proposta, aprova explicitamente ID e recebe resultado Codex. Projeto-piloto: snapshot sanitizado do Barber Manager. API localhost permite fluxo equivalente mesmo sem WhatsApp.
## P0
- Compose: gateway Fastify, worker, PostgreSQL, Redis. WhatsApp via adapter Evolution experimental, opcional após validação; fake sempre disponível.
- Chat PT-BR; sessão por grupo ou local, histórico persistente limitado; ideias/decisões via chat. OpenAI Responses API do starter; sem troca de SDK desnecessária.
- GitHub leitura limitada a repo autorizado (metadata, issues) e Vercel leitura a projeto autorizado (deployment e logs se disponíveis); evidência real, não hipótese vendida como fato.
- Tarefa imutável vinculada a projeto, sessão e dono, critérios de aceite. Aprovação explícita, fila idempotente, resultado persistido e consulta/notificação. Codex RO, snapshot local sanitizado.
- Política determinística fora do modelo; logs redigidos, usage quando retornado, limites de tempo e custo. Smoke fake e teste real manual.
## P1 (após aceite)
Export Markdown, memória estruturada, benchmark de contexto, Context Mode/Graphify, custo mensal e streaming. Escrita/PR só novo threat model, workspace descartável, credencial separada e aprovação específica.
## Fora
SaaS, multi-tenant, UI, áudio, anexos, RAG/pgvector, Kubernetes, deploy/merge, coleta de histórico do WhatsApp, memória Plus compartilhada. API pode gerar cobrança. WhatsApp Web não oficial pode quebrar ou suspender conta; validar política e usar número secundário.
## Definition
P0-local = A01–A12 com mocks; MVP real = A13–A16 também. 8h meta, 12h limite. Se integração externa bloquear, entregar P0-local e registrar bloqueio sem maquiar.
