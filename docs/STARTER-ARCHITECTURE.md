# DevPilot — arquitetura inicial
Inspirado no gateway central do OpenClaw (https://docs.openclaw.ai/): adaptadores de canais, sessão por conversa, supervisor, ferramentas com políticas e execução isolada. Referência Codex: https://learn.chatgpt.com/docs/codex-sdk.

Implementado no scaffold: API local autenticada, histórico PostgreSQL limitado a 12 mensagens, supervisor via Responses API, fila BullMQ, aprovação explícita por endpoint, worker Codex somente leitura e relatório. Não há acesso automático ao ChatGPT pessoal. API faturada separadamente.

Próximas etapas: adaptador WhatsApp (avaliar OpenClaw ou Evolution API com número secundário, allowlist de grupo/remetente, deduplicação e assinatura do webhook); GitHub App read-only e Vercel logs; roteamento de skills por intenção; pgvector se recuperação textual se mostrar insuficiente; métricas de tokens por tarefa; exportação Markdown; executor com workspace descartável, credenciais de escopo mínimo e PR sem merge. Não montar docker.sock. Não publicar portas de banco/Redis. Não usar mensagens do grupo como aprovação automática.

Skills candidatas, não instaladas: mattpocock/skills (diagnose, grill-me, tdd), obra/superpowers (systematic-debugging, verification-before-completion), JuliusBrussee/caveman, mksglu/context-mode, muratcankoylan/Agent-Skills-for-Context-Engineering. Revisar licença, commit, scripts e conflitos antes de incorporar. Comparar tokens e taxa de sucesso em tarefas iguais.

Limitações: fila e banco não possuem outbox transacional; queda entre aprovação e enqueue pode deixar tarefa pendente de reconciliação. Sem recuperação de jobs running após crash, sem serialização por sessão, sem rate limit, sem integração WhatsApp/GitHub/Vercel, sem escrita ou PR. Não usar em produção.
