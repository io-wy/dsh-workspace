# DSH Workspace

[中文说明](README.zh.md)

`dsh-workspace` is a browser plugin for DeepSeek Harness. It includes a live session board, Workspace links, prompt shortcuts and embedded service interfaces. The board projects existing DSH sessions without creating a second task model or adding a New Task flow.

The current version targets DeepSeek Harness `0.2.2-rc.5`.

Sessions are still started through the normal DSH entry points. The board updates automatically as sessions are created, run, block on user input, or complete.

The sidebar also includes a [prompt shortcut editor](docs/slash-commands.md): save a command name and prompt, then use `/name` in a session to expand or submit it through DSH's native input trigger. The [service launcher](docs/services.md) saves deployed service entries. Every service opens inside DSH with the sidebar retained, and DSH forwards requests to the saved deployment address.

The [code diff panel](docs/diffs.md) compares two independently selected local commits or reviews DSH's native AI turn snapshots, with a file selector, line numbers and added/deleted counts. Commit comparisons are read-only; AI snapshots may be unavailable after the Host restarts or releases a session.

## Workspace model

Each Session has exactly one Primary Workspace derived from DSH. The board can additionally link any number of Workspaces for search, filtering, and project-scope organization; links never change the agent's default execution directory.

- Cards show the Primary Workspace and `+N` valid links
- Workspace filtering matches either the primary owner or a link
- Session details can search, add, and remove Linked Workspaces
- Links to deleted Workspaces are ignored automatically
- Archived Sessions keep their links; records are lazily removed only after a Session disappears from the complete catalog

Only non-empty Linked Workspace ID lists are persisted; the Primary Workspace is never copied. Link records currently use versioned local storage in the Web client.

## Columns

- **Not started**: created, but no turn has started
- **Running**: the agent is working
- **Needs attention**: waiting for approval, plan review, or an answer
- **Just completed**: a background session finished and has not been opened yet
- **Idle**: conversation history exists and nothing is currently running or blocked

The states come directly from the DSH client runtime. Opening a just-completed session clears DSH's completion reminder, so the card naturally returns to Idle. Archived sessions follow native DSH behavior and stay out of the board.

## Install locally

Install from a local checkout:

```sh
git clone https://github.com/io-wy/dsh-workspace.git
cd dsh-workspace
pnpm install
pnpm run typecheck
pnpm run build
npx @deepseek-ai/dsh plugin --profile web add .
```

Start the Web profile and open **Session board** from the sidebar:

```sh
npx @deepseek-ai/dsh web
```

Cards can be searched by title, Session ID, working directory, or Workspace. Selecting a card opens its details, where Linked Workspaces can be managed or the original DSH Session opened.

## Design constraints

- DSH's Session list is the only source of truth
- The board adds no Storage Domain, custom RPC, or polling layer
- The Host registers one authenticated forwarding route for all service entries
- A separate authenticated read-only route serves commit comparisons and native AI snapshots
- The board cannot create, delete, or mutate sessions
- Local UI state holds search, Workspace filtering, and the selected Session details
- The Primary Workspace is derived, never duplicated in plugin storage

## License

[MIT](LICENSE)
