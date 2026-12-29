# Octo (Lucas Marujo)
Leia generic.md. Requer Octo e o agente Codex (ou outro compatível) instalados e autenticados. Configure o MCP de forma explícita no agente líder, se desejar delegação automática:
```toml
# ~/.codex/config.toml (mesclar manualmente; não sobrescrever)
[mcp_servers.orkai]
command = "octo"
args = ["mcp"]
```
No Windows/macOS a CLI pode exigir build à parte; se estiver instalada como orkai, ajuste command. Consulte a documentação para sua versão.
Abra Octo, selecione a raiz, inicie uma sessão líder e envie `forge prompt --adapter octo` (a saída do comando).
Use as ferramentas MCP efetivamente descobertas: start_agent, wait_for_agent, read_agent, send_to_agent, stop_agent, list_agents. Prepare a worktree forge/<id> e claim pelo Forge ANTES do start_agent, indique a pasta preparada e desative a criação automática de outra worktree. Se a ferramenta não aceitar cwd existente, use sessão manual, não relaxe o contrato de branch. Acompanhe IDs, respeite limites, use Observe/Moderate e aprovação humana; não use Bypass. O Octo não substitui os gates Forge. Não configure MCP automaticamente.
Fonte: https://github.com/lucasmarujo/octo/blob/main/docs/reference.md#agents-that-start-agents-octo-mcp
