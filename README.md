# Bonnie Codes

Bonnie Codes is a desktop app for running Claude Code and Codex agents on your projects. It keeps every plan, agent and change in one view so you don't lose track of them. It's also on your phone.

<!-- DEMO VIDEO: drop the video or a poster image linking to it here. Replace this comment when the demo exists. -->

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
- Pair your iPhone and continue the same live agent sessions from it.

## Download

| Platform | |
| --- | --- |
| Mac (Apple silicon, macOS 13 or later) | [Download](https://bonniebuilds.com/download) |
| Windows 10 and 11 (installer not signed yet) | [Download](https://bonniebuilds.com/download) |
| iPhone | [App Store](https://apps.apple.com/us/app/bonnie-codes/id6835009262) |
| Linux | Use the command-line tool below |

The app runs your own Claude Code or Codex account. Pricing is on the [download page](https://bonniebuilds.com/download).

## Command-line tool and MCP server

Linux, servers and codespaces have no desktop app, so the command-line tool covers them. It also serves Bonnie's tools to Claude Code, Codex and Cursor over MCP.

```sh
npm install -g @bonniebuilds/codes   # Node 22.19 or later
bonnie login
```

Add it to your agent:

```sh
claude mcp add bonnie -- npx -y @bonniebuilds/codes mcp
codex mcp add bonnie -- npx -y @bonniebuilds/codes mcp
```

Or use the hosted server, which signs you in with your browser: `https://codes.bonniebuilds.com/mcp`.

The tools cover reviews and their defects, projects and plans, and Bonnie's memory. Full instructions are in the [package README](https://www.npmjs.com/package/@bonniebuilds/codes).

## Contact

developers@bonniebuilds.com · [bonniebuilds.com](https://bonniebuilds.com)

## License

Apache-2.0
