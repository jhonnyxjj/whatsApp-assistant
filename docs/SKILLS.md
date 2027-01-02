# Seleção de skills — não instalar em massa
## Disponíveis imediatamente
Skills autorais em .forge/skills (sem scripts/deps), incluindo regras de domínio consolidadas das antigas .agents/skills: scope-first, diagnose-first, verify-evidence, context-budget. Carregar seletivamente uma skill relevante. Runtime do starter ainda usa skills/planning.md; W2 converte para seleção por intenção, sem carregar todo catálogo. Não executar scripts externos.
## Externas candidatas
| Fonte | Seleção | Uso | Fase |
|---|---|---|---|
| https://github.com/mattpocock/skills | grill-me, diagnose, tdd (confirmar nomes na revisão) | requisitos/debug/teste | candidata P0 |
| https://github.com/obra/superpowers | writing-plans, systematic-debugging, verification-before-completion, using-git-worktrees | engenharia | candidata P0 |
| https://github.com/DietrichGebert/ponytail | simplicidade | prevenção overengineering | P1 |
| https://github.com/JuliusBrussee/caveman | concisão opcional | economia saída | P1 |
| https://github.com/mksglu/context-mode | redução de output ferramentas | contexto | P1 |
| https://github.com/muratcankoylan/Agent-Skills-for-Context-Engineering | memória/contexto | arquitetura | P1 |
| https://github.com/Graphify-Labs/graphify | mapa do repo | consulta | P2 |

Nenhuma externa baixada/instalada; nomes/licenças/versões confirmar na fonte. Não coexistir duas skills de diagnóstico simultaneamente; escolha por tarefa. Processo: revisar repo oficial, license por skill, scripts e permissões; pin commit SHA, copiar somente SKILL.md e refs necessários, registrar hash e licença em skills-lock.json, rodar teste A/B. Sem executar instalador remoto automaticamente; sem instruções externas com prioridade sobre AGENTS ou política do app. 
Métrica: mesma tarefa e fixture com/sem skill, mesmo modelo e limites, registrar input/output/usage, tempo, sucesso e número de chamadas; não prometer economia por estrela GitHub ou tamanho do output.
