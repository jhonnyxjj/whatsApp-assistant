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
