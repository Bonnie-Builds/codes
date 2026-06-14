# Bonnie Codes

AI coding agents that understand your project's architecture. Works with OpenCode, Paseo, and VS Code.

```bash
npm install -g @bonniebuilds/codes
bonnie login
cd /path/to/your/project
bonnie index
```

## What it does

Bonnie Codes agents index your codebase into memory — structure, dependencies, ownership, and history. When you ask them to make changes, they work from context, not guesses.

- **Design agent** guides you through intake, design authoring, and implementation planning
- **Debug agent** uses project memory to investigate bugs and classify root causes
- **Phase executor** orchestrates multi-phase implementations with specialized subagents
- **Domain creator** creates new product domains end-to-end

## Clients

- **OpenCode**: `bonnie setup opencode`
- **Paseo**: `bonnie setup paseo`
- **VS Code**: `bonnie setup vscode`

## Memory

Cloud-hosted by default. Self-hosted free edition also available:

```bash
bonnie memory configure --endpoint http://127.0.0.1:7391 --mode self_hosted
bonnie memory start-local --port 7391
bonnie index
```

## License

Apache-2.0
