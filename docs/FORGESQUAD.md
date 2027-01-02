# DevPilot — piloto Forge Squad 0.3
A branch sprint/w3-integrations continha o trabalho W3 e já incluía a migração anterior. O piloto parte dela sem apagar código, branches, evidências ou critérios. Os onze IDs, owners, dependências e A01–A16 são preservados. tasks.json foi removido como DAG duplicado; .forge/plan.json é a única fonte executável. Quatro skills duplicadas foram consolidadas em .forge/skills com suas regras de domínio.

## Instalação no host
O toolkit não precisa de banco ou Docker; o aplicativo DevPilot continua usando sua infraestrutura existente. Node 22/24, Git e, apenas para live, Codex CLI instalado/autenticado. Use o commit fixado em .forge/toolchain.json e não a ponta de main.
```sh
git clone https://github.com/jhonnyxjj/forge-squad.git ../forge-squad
git -C ../forge-squad checkout --detach 5a5632c749895fbefb7dff1dcdc059c8869c1251
cd ../forge-squad
npm ci --ignore-scripts
cd -
export FORGE_SQUAD_HOME="$(cd ../forge-squad && pwd)"
npm ci --ignore-scripts
npm run validate:plan
npm run typecheck
npm test
npm run forge -- doctor
npm run forge -- summary
npm run forge:pilot
```
PowerShell: defina `$env:FORGE_SQUAD_HOME=(Resolve-Path ../forge-squad).Path`. O wrapper recusa commit diferente ou checkout sujo. O piloto usa clone temporário, driver simulado, worktrees e comandos reais locais, não gasta tokens, não aciona produção nem muda o plano original.

## Execução
Leia docs/SPEC.md, CONTRACTS.md, SECURITY.md, TASKS.md e ACCEPTANCE.md. Reconcilie git status, worktree list, estados e resultados antigos; T31/T32 têm código W3 parcial, não marque concluído por existência de arquivos nem repita antes da auditoria. O manifesto autorizado deve incluir as dependências selecionadas, a baseline HEAD e comandos verificáveis por critério. Não inclua T60 sem autorização separada do live. Se já existir state local, preserve e reconcilie a assinatura; não sobrescreva ou tente bypass. Consulte docs/RUNTIME.md no checkout Forge fixado para formato de manifesto e limites.

```sh
npm run forge -- run --authorized /absolute/manifest.json --step
npm run forge -- run-status
npm run forge -- run-resume --authorized /absolute/manifest.json
```

O runner cria worktree por tarefa/papel, sessão própria por DEV/QA/REVIEW, branch de integração local e checkpoints, sem alterar main. Não execute claim/gate/launch manual junto ao run gerenciado. Para instalar deps nas worktrees DEV/QA/QA final, autorize prepare no manifesto (argv de npm ci --offline --ignore-scripts, usando o npm-cli.js via Node se necessário no Windows). O cache deve ser pré-carregado no host; sem acesso automático a rede. Preparação não pode alterar arquivos rastreados/não ignorados. T00/T50 somente de evidência podem ser autorizadas em allowNoChange, sem dispensar testes/gates. Uma sessão interrompida sem prova de conclusão bloqueia; não remova lock, runtime ou history sem reconciliação. Octo/Claude live ainda não têm driver comprovado. MCP é somente leitura; configure conforme documentação Forge no host, não com secrets em repositório.

## Segurança do app
CODEX_ENABLED=false. Nenhuma credencial, deploy, acesso WhatsApp real, Docker socket, container privilegiado ou merge main. O worker do app permanece separado da orquestração de desenvolvimento. G0–G4 e A01–A16 continuam em docs/ACCEPTANCE.md. Teste real exige ambiente local autorizado; não confunda mocks/W3/CI com aceite de produção. T60 permanece separado. Compose quando autorizado: projeto/porta próprios por worktree; não copie .env. Não faça docker compose down -v sem consentimento.


## Validação separada: ferramenta de engenharia vs aplicação (2027-01-02)

Forge Squad 0.3 permanece uma ferramenta local de desenvolvimento e CI, fora do deploy, dos containers e da execução do WhatsApp Assistant em produção. O pin da ferramenta continua no SHA testado `5a5632c749895fbefb7dff1dcdc059c8869c1251`; merge do piloto PR #3 na branch de trabalho W3: `d111120b05b2b016766b2fd7a755c85a9ee187a2`. A main do aplicativo não faz parte desse merge. Nenhum deploy, ativação de T60 ou mudança de CODEX_ENABLED é autorizado por ele.

### A. Prontidão operacional do Forge (desenvolvimento)
- [x] CI [piloto](https://github.com/jhonnyxjj/whatsApp-assistant/actions/runs/53320540543): 8/8 jobs, 11 IDs, typecheck, 17 testes W3 e seis sessões simuladas.
- [ ] Validar preflight no PC e MacBook do operador com o pin fixado, os comandos deste documento e clone descartável.
- [ ] Depois de autorizar provedor/modelo/escopo/orçamento, executar piloto Codex CLI real numa tarefa pequena de desenvolvimento, DEV/QA/REVIEW separados, `--step`, no máximo uma tarefa inicial. Conferir ownership, SHA, testes, checkpoints, ausência de vazamento e integração local; preservar a branch fonte.
- [ ] Confirmar falhas negativas e retomada sem despachos duplicados, medir tempo, tokens/custo real e recursos; só aumentar concorrência após aprovação. Octo e Claude exigem drivers e validação próprios.
- [ ] Registrar evidência sanitizada conforme gates F0–F6 em docs/RUNTIME.md do Forge; não confundir esse aceite com execução real do aplicativo. O commit fixado continua sendo a referência de código; a versão atual da documentação está em https://github.com/jhonnyxjj/forge-squad/blob/main/docs/RUNTIME.md.

### B. Prontidão de produção do WhatsApp Assistant
A fonte de verdade continua sendo [ACCEPTANCE.md](ACCEPTANCE.md), os contratos, G0–G4 e A01–A16. Esse roteiro organiza o trabalho sem substituir os critérios originais nem presumir PASS de evidência anterior.

| Etapa | Ação e condição de aprovação | Situação inicial |
|---|---|---|
| G0/G1 | Auditar W1–W4 e os 11 IDs no DAG único, código W3 parcial, evidências e SHA; congelar contratos, rodar plan/typecheck/test e ownership | Piloto W3/CI passou; auditoria global pendente |
| G2 | Integrar conforme ordem do aceite W1 W2 W4 W3 em branch candidata, sem reexecutar tarefas concluídas com evidência válida; verificar diffs e regressões | Pendente |
| G3/A01–A12 | Compose config/build/up --wait/health, persistência e restart, autenticação/autorização, idempotência, webhook fake, escopo, crash recovery, worker RO, timeout, observabilidade/limites; testes negativos e segurança | Pendente para candidato completo; não inferir por CI |
| G4/A13–A16 | Após consentimento, credenciais mínimas e orçamento separado: WhatsApp real em grupo autorizado, GitHub RO, Vercel consulta RO, OpenAI/Codex diagnóstico RO com prova de hash/uso e isolamento real | BLOCKED até autorização e ambiente live |
| Go/no-go | Revisão humana de todos os gates e evidências, backups/restauração testados, configuração/secrets fora de Git, rollback/reversão e monitoramento definidos, sem falhas bloqueantes | Pendente; deploy não autorizado |

Em G3, usar ambiente isolado, dados sintéticos e projeto Compose/portas exclusivos; preservar volumes e histórico. Seguir os comandos em ACCEPTANCE.md; não publicar configuração expandida, logs brutos ou dados pessoais. Registrar resultados, SHA, comandos, data e evidências redigidas em docs/RESULTS.md; ausência de credenciais, ambiente ou autorização é BLOCKED, não PASS. Manter `CODEX_ENABLED=false` e T60 separado até aceite live explícito; nenhum modelo aprova a própria execução. O Forge não precisa estar instalado nos servidores do aplicativo.
