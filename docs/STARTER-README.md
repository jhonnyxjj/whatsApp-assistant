# DevPilot 0.1 — scaffold experimental

Requer Docker Desktop/Compose. Nenhum Node ou banco instalado no host. Copie `.env.example` para `.env`, substitua senha/token por valores aleatórios, configure chave e modelo OpenAI disponíveis na sua conta. Para Codex, configure chave separada e CODEX_ENABLED=true. Coloque uma cópia de um repositório sem segredos em workspace/ (montagem somente leitura).

```sh
docker compose up --build -d
docker compose ps
docker compose logs -f api worker
```

API em localhost:8080. Exemplos Bash (no Windows use Git Bash ou curl.exe com aspas adequadas):

```sh
curl http://localhost:8080/health
curl http://localhost:8080/chat -H 'Authorization: Bearer SEU_TOKEN' -H 'Content-Type: application/json' -d '{"session":"pessoal","message":"Planeje meu MVP"}'
curl http://localhost:8080/tasks -H 'Authorization: Bearer SEU_TOKEN' -H 'Content-Type: application/json' -d '{"prompt":"Investigue a arquitetura do repositório"}'
curl -X POST http://localhost:8080/tasks/ID/approve -H 'Authorization: Bearer SEU_TOKEN'
curl http://localhost:8080/tasks/ID -H 'Authorization: Bearer SEU_TOKEN'
```

Parar: `docker compose down` (preserva volumes). Não usar `-v` se quiser manter memória.

Este pacote é um scaffold, não uma integração completa. Docker e instalação de dependências não foram validados no ambiente de geração. Versões transitivas ainda não travadas; gere e revise package-lock.json antes de produção. O sandbox Codex pode exigir configuração adicional no Docker; não desative o sandbox para contornar falhas. Veja docs/ARCHITECTURE.md.
