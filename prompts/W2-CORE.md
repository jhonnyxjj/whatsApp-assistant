# Worker 2 — Gateway e supervisor (T21,T22)
Leia AGENTS.md e docs. Escreva apenas paths W2. 
T21: modularize api.ts mínimo; Fastify inject com provider fake; autenticação e política fora do modelo, sessão/owner, histórico limitado e sanitize external data. Carregue só skill relevante; Responses API real com modelo configurável e timeout, uso observado; uma chamada/evento, 20/min/sessão. Integre ReadPort do W3 por interface, fallback explícito. Exporte chat e serviços para adapters. 
T22: create/get/approve (UUID, actor/session, estado e immutable proposal), outbox transação, dispatcher jobId único, CAS e recuperação de enqueue. Teste não aprovado, outro dono, duplicatas concorrentes e queda entre commit/enqueue. Não chame serviço pago em tests. Registre rota WhatsApp W3 via import após contrato. 
A02–A05,A07,A08,A10,A12; não toque DB migration (W1), adapters (W3), executor (W4). Se precisar deps/contrato, peça supervisor. Entregue teste, SHA e limites.
