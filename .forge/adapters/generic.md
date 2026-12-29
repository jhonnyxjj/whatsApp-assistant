# Contrato portátil de execução
ForgeSquad é a fonte de verdade do DAG, ownership, estado e evidências. O host é substituível: Codex, Octo, Orca, Claude ou qualquer ambiente com sessões e acesso Git. Não há dependência de SDK.
## Operações requeridas
- Preparar: criar localmente worktree/branch forge/<id> na base autorizada; verificar SHA. Registrar claim no checkout central antes de lançar.
- Iniciar: enviar brief com task, papel, caminhos permitidos, base, branch, comandos, aceite e orçamento. Usar o diretório existente; não permitir que o host mude a branch por conta própria.
- Observar: guardar o ID de sessão do host nas evidências locais sanitizadas; aguardar/consultar estado; status do host não equivale a PASS.
- Mensagem e pausa: usar a API/sessão do host ou encaminhar manualmente. Se não houver suporte, bloquear ou operar manualmente. Nunca ampliar privilégios.
- Handoff: validar commit e SHA, registrar evidências pelo CLI no checkout central. QA e REVIEW devem ser independentes, revisar o SHA específico, não escrever no worktree do dev. Registrar gates e finish só conforme o workflow.
- Retomar: reconcile IDs, git refs e estado Forge antes de relançar. Não despachar uma tarefa ativa novamente.
O adaptador é um guia operacional para o supervisor (não um driver binário que invoca o host). Um novo host precisa mapear essas operações e comprovar capacidade antes de rodar; sessões manuais são o fallback universal. Não é garantida compatibilidade automática com qualquer produto. Nenhum adaptador instala software, inicia sessão, consome tokens ou aprova ações na inicialização.
