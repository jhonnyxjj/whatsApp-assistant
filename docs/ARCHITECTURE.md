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


## Decisão de arquitetura — operação híbrida (2027-01-02)

Direção aprovada pelo operador: o WhatsApp Assistant não deve depender do PC gamer ou do MacBook ligados para conversar e consultar o estado das tarefas. Priorizar inferência local sem tarifa por token quando o PC estiver disponível e inferência hospedada de baixo custo (preferência por cota gratuita) quando não estiver. Trata-se de direção futura de arquitetura, não de infraestrutura provisionada, provider homologado ou troca do P0. SPEC.md, CONTRACTS.md, SECURITY.md, A01–A16 e G0–G4 permanecem válidos; qualquer alteração contratual exige revisão explícita.

### Topologia e roteamento propostos
- Gateway/adapter, PostgreSQL (fonte de verdade de histórico e decisões), Redis/outbox e política de tarefas devem ter host persistente independente do PC. Definir infraestrutura e custo/segurança posteriormente; não expor gateway administrativo ou Ollama diretamente à internet. Conectar host local por canal privado autenticado.
- Separar port do modelo de conversa/planejamento e port de execução técnica. Provedor local preferencial: Ollama com modelo a escolher conforme hardware e avaliação no português. Um provedor remoto configurado e aprovado atende a conversa se o local estiver desligado, inelegível ou indisponível. Health e identidade do executor comprovados antes do dispatch. Propostas estruturadas validadas pelo backend; roteamento e autoridade não são decisões do LLM.
- Codex permanece executor de diagnósticos técnicos RO autorizados. PC desligado não equivale a autorizar Codex pago; se houver executor hospedado configurado, disponível e aprovado para a tarefa, poderá atender sem o PC. Na ausência dele, a tarefa fica aguardando na fila, sem simular execução; o chat hospedado continua funcionando. Não promover automaticamente tarefa local ambígua para executor pago nem reexecutar dispatch incerto. Ollama como executor alternativo apenas após port, isolamento, testes de qualidade/segurança e aceite separados.
- Preservar histórico, identidade por sessão/projeto, resumo/decisões versionados e contexto mínimo necessário sob controle do backend; mesma política e esquema de proposta em todos os provedores. Memória estruturada/retrieval são evolução P1, não promessa de memória perfeita. Redigir segredos, dados pessoais e código confidencial; conteúdo de logs e repositórios é dado não confiável. Não encaminhar histórico completo para fornecedor remoto.
- Não fazer auto-upgrade, fallback para modelo pago, cobrança ou retry de execução técnica sem autorização de escopo/orçamento. Respeitar cotas, circuit breaker/timeout e erro claro quando nenhuma rota elegível estiver disponível. Cotas gratuitas podem mudar, não são SLA. Manter `CODEX_ENABLED=false` e T60 bloqueados até os gates live aplicáveis.

### Candidatos hospedados (avaliação, não seleção definitiva)
- [DeepSeek V4 Flash 0731 via OpenRouter](https://openrouter.ai/deepseek/deepseek-v4-flash-0731:free): variante gratuita listada; limites [OpenRouter](https://openrouter.ai/docs/api_reference/limits), disponibilidade e política do endpoint a verificar com conta real e dados sintéticos. A [API oficial DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) é tarifada por tokens. Não usar endpoint gratuito que treine/retenha dados sensíveis; conferir controles [de privacidade](https://openrouter.ai/docs/guides/privacy/provider-logging), bloquear fallback pago.
- [GroqCloud Qwen](https://console.groq.com/docs/rate-limits): cota gratuita publicada para Qwen (varia por modelo/conta); comparar família com Ollama e validar [controles de dados](https://console.groq.com/docs/your-data).
- [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/): franquia gratuita diária em unidades de computação; verificar elegibilidade do modelo e latência. [Qwen hospedado](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/) é candidato.
- [Gemini Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing): cota grátis em modelos elegíveis, mas [termos gratuitos](https://ai.google.dev/gemini-api/terms) não são adequados a conteúdo sensível/confidencial. Somente dados sintéticos ou não sensíveis até política aprovada.

### Validação antes de mudar o provider
1. Auditar o port de chat e contratos atuais, preservar a implementação OpenAI do P0. Criar adaptadores e configurações injetáveis em branch própria só após autorização; validar schema, credenciais, timeouts e quotas sem secrets no código.
2. Comparar casos sintéticos idênticos em PT-BR entre Ollama local e candidatos cloud: intent, contexto, proposta JSON correta, consulta RO, recusas, resposta factual e latência/custo. Não mandar histórico de outros projetos; validar sessão e escopo antes de qualquer ferramenta.
3. Simular PC online/offline, queda durante resposta, limite 429, reinício do gateway/worker, falta de quota e troca de provider: continuidade do contexto, nenhuma dupla entrega ou execução, nenhuma aprovação pelo modelo e nenhuma cobrança inesperada.
4. Testar desconexão/remoto sem abrir rede pública, verificar cancelamento/estado e observabilidade sanitizada. Confirmar host persistente e política de acesso pelo operador; sem deploy nesta decisão.
5. Registrar por provider o resultado PASS/FAIL/BLOCKED, modelo/versão, uso, custo observado e limite; só habilitar roteamento aprovado, mediante revisão explícita. O Forge Squad continua ferramenta de desenvolvimento, fora do runtime da aplicação.
