---
name: context-budget
description: Scope context and avoid expensive repetition when reading code, logs or agent status.
---
Use task brief and exact criteria first; read only relevant contracts, symbols and nearby tests. Search paths before opening files; use narrow ranges, targeted diff and failure excerpts. Record full sanitized command output locally, but return exit code, key error, SHA and artifact reference. Prefer `forge summary` over repeated full status; open one task with `forge brief <id>`. Declare any missing or omitted evidence; expand only when needed.
Use the smallest number of agents that can meet independent gates; don't parallelize dependent tasks or duplicate exploration. Compare provider-reported input/output/cache tokens and successful deliveries. Bytes are a separate proxy, not tokens; never claim an unmeasured saving. Respect user-authorized run budgets.


## DevPilot — regras do domínio
Leia somente dados necessários. Limite história, tamanho de logs, queries e respostas conforme contratos. Resuma sem apagar evidência crítica e preserve identificador da fonte. Registre tokens observados; sem estimativa de economia como fato. Nunca inclua segredo.
