# Bonnie Codes

Bonnie Codes is a desktop app for running Claude Code and Codex agents on your projects. It keeps every plan, agent and change in one view so you don't lose track of them. It's also on your phone.

[Website](https://bonniebuilds.com) · [Download](https://bonniebuilds.com/download) · [iPhone app](https://apps.apple.com/us/app/bonnie-codes/id6835009262) · [How it compares](https://bonniebuilds.com/compare) · [Platform](https://bonniebuilds.com/platform)

## What you can do

- Sign in with your browser and stay signed in.
- Open your projects and see each one's plans, live changes and issue counts.
- Chat with Claude Code in a project. The chat docks small or full.
- Choose the agent, model, thinking level and permission mode before you start, and change them while it runs.
- Answer an agent's question, and see everything waiting on you in one list.
- See every agent, its status and when it was last active.
- Turn a plain chat into a saved plan, then accept the plan and have it built.
- Track issues, and keep tasks on a board with Ready, Working, Review and Done columns.
- Turn the macOS sandbox on or off per project, and switch your MCP servers on or off one by one.
- Pair your phone and continue the same live agent sessions from it.

## Download

| Platform | |
| --- | --- |
| Mac (Apple silicon, macOS 13 or later) | [Download](https://bonniebuilds.com/download) |
| Windows | Coming soon |
| iPhone | [App Store](https://apps.apple.com/us/app/bonnie-codes/id6835009262) |
| Linux | Coming soon |
| Android | [Google Play](https://play.google.com/store/apps/details?id=com.bonniecodes.app) |

The app runs your own Claude Code or Codex account. Pricing is on the [download page](https://bonniebuilds.com/download).

## MCP server

Add Bonnie to the agent you already use. It's hosted, so there's nothing to install, and it signs you in with your browser the first time.

```sh
claude mcp add --transport http bonnie https://codes.bonniebuilds.com/mcp
codex mcp add bonnie --url https://codes.bonniebuilds.com/mcp
```

Cursor, in `.cursor/mcp.json`:

```json
{ "mcpServers": { "bonnie": { "url": "https://codes.bonniebuilds.com/mcp" } } }
```

Your agent can save and recall the memory you share with your team, follow your plans, start a scan of a GitHub repository, and read the bugs it finds. You need a Bonnie Codes plan. Scans also need your GitHub account.

## Command-line tool

For servers and codespaces, with no desktop app needed. It can also run the MCP server on your own computer.

```sh
npm install -g @bonniebuilds/codes   # Node 22.19 or later
bonnie login
```

Full instructions are in the [package README](https://www.npmjs.com/package/@bonniebuilds/codes).

## Contact

developers@bonniebuilds.com · [bonniebuilds.com](https://bonniebuilds.com)

## License

Apache-2.0
