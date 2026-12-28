## Quick start with the current setup

**Open a project → explore → delegate → review the diff → run checks → decide what to keep.**

> [!tip] Two shortcuts to remember
> In the `Herdr` tab of `Ghostty`, press `Ctrl+B`, release both keys, then press `?` for workspace help. Inside `Neovim`, press `Esc`, then `Space`, then `?` to search editor actions. Use `Ctrl+B m` to read this page anywhere in `Herdr`.

1. Choose the **Herdr** tab. Press `Ctrl+B c` for a fresh shell tab. For a dedicated project workspace use `Ctrl+B Shift+N` instead. Run `desk /path/to/project` with your project directory, or run `desk` if your shell is already there. Quote paths containing spaces.
2. In the upper-left editor press `Space f`, type part of a filename, and press `Enter`. Use `Space /` to find text. If the tree takes too much room, press `Space e`.
3. Press `Ctrl+B t` to delegate. Enter a short task name, choose `codex` or `claude`, choose the checkout, type the task and confirm with `y`. The default creates an isolated branch from the current commit. Type `here` only when the agent should see the current files, including uncommitted work.
4. Press `Ctrl+B d` to monitor agents. Select one with `j` or `k`. Press `Enter` to visit its live pane or `o` for searchable recent output. The first launch in a project may ask you to sign in or confirm trust.
5. In the dashboard press `g` to inspect the selected agent’s changes in `Lazygit`. Press `q` to return. The first run can show a welcome screen.
6. To run checks for an isolated task, focus its pane, press `Ctrl+B -` for a shell below it, and verify `pwd` and `git status --short --branch`. For a shared task, use the lower-left shell of the original layout. Run the project’s checks before integrating the changes.

For a conversation beside your editor, press `Ctrl+B l` and run `codex` or `claude` manually in the right shell. The dashboard also detects manually started agents. `desk` alone never starts an agent.

## Workspace layout

```text
Ghostty → tmux → Herdr → project tab
┌───────────────────────────────┬───────────────────────┐
│ Neovim · tree and editor      │ Codex or Claude Code  │
│ Search, inspect, edit         │ Live agent output     │
├───────────────────────────────┤ Questions and replies │
│ Shell · tests and Git         │                       │
└───────────────────────────────┴───────────────────────┘
```

`desk` splits only the calling pane. It passes the same directory to the editor and both new shells. Use a fresh tab for another layout. Exiting the editor returns to the shell that launched it. The other panes remain open.

| Component | Purpose | Availability |
| --- | --- | --- |
| `Ghostty` | Hosts the terminal window, fonts and native clipboard shortcuts. | Installed |
| `tmux` | Supplies the current outer tab bar. Its prefix is `F12`. The other shell tabs sit outside `Herdr`. | Configured |
| `Herdr` | Groups projects, panes and agents. Keeps running sessions available after the client detaches. | Installed, both agent integrations current at inspection |
| `Yazi` | Run `yazi` to browse directories with previews. Press `q` to return to the shell. | Installed |
| `Neovim` | Read and edit files. `Telescope` searches, `Glance` shows code relationships, and `Gitsigns` previews individual changes. | Configured |
| `Codex CLI` and `Claude Code` | Investigate, implement or review a specific task in an interactive pane. | Installed |
| `Git` | Check the branch, inspect changes and isolate parallel edits with worktrees. | Installed |
| `Lazygit` | Interactive file and hunk review in a popup. | Installed via Homebrew |


## Current shortcuts

A plus sign means hold keys together. A space means press the next key after releasing the previous one. Uppercase letters require `Shift`. The tables cover the workspace controls and editor actions for this workflow. For all built-in application commands use each tool’s help.

### Herdr

Press `Ctrl+B` before each key in this table. The outer `tmux` tab bar uses `F12`. In the independent shell tabs, return to the Herdr tab before using workspace shortcuts.

| Next key | Current behavior |
| --- | --- |
| `?` | Show active bindings. Press `/` to filter. |
| `t` | Open the new task form. Confirm to launch a named agent and deliver one prompt. |
| `d` | Open the live agent dashboard. Press `q` to close. |
| `a` | Open the Go To picker for agents and terminals. |
| `g` | Open `Lazygit` in the current checkout. Press `q` to close. |
| `f` | Open `Yazi` at the pane directory. Use arrows to browse and `q` to close. This popup does not change the parent shell’s directory. |
| `m` | Read this manual in `less`. Use `/` to search, `n` to repeat and `q` to close. |
| `G` | Open the Git worktree dialog for an isolated branch and checkout. |
| `P` | Rename a pane after its task so it is easier to find. |
| `Tab` / `Shift+Tab` | Cycle to the next or previous pane. |
| `R` | Reload the Herdr configuration. |
| `s` | Open Herdr settings. |
| `w` / `N` / `W` | Navigate workspaces, create a workspace or rename it. |
| `b` | Toggle the sidebar to gain horizontal space. |
| `c` / `n` / `p` | Create a tab, go to the next tab or return to the previous one. |
| `1`–`9` / `T` | Jump to a numbered tab or rename the current tab. |
| `v` / `-` | Split right or down. |
| `h` / `j` / `k` / `l` | Focus left, down, up or right. |
| `H` / `J` / `K` / `L` | Swap the focused pane with its neighbor in that direction. |
| `r` / `z` | Enter resize mode or toggle zoom. |
| `[` / `q` | Enter copy mode or detach the client. |
| `x` / `X` / `D` | Close the pane, tab or workspace. Closing can end running processes. Use detach to preserve them. |

**Inside the picker**, press `/` to search. Outside the search field, `b`, `w`, `i`, `d` filter blocked, working, idle and done agents. Use `a` for all terminals. Move with the arrow keys and press `Enter` to focus a result. `Esc` backs out.

**Inside copy mode**, press `/` to search forward or `?` to search backward, then `n` or `N` to repeat or reverse. Press `v` to begin selecting and `y` to copy. Use `Esc` to clear a search or selection and exit. The agent continues working as you read.


### Neovim

Use normal mode. Press `Esc` to leave insert mode. In the action menu, type a few letters, press `Enter` to run the selected action or `Esc` to cancel.

| Keys | Action | When to use it |
| --- | --- | --- |
| `Space ?` | Editor help | Search the Terminal OS editor actions by name. |
| `Space f` | Find file | You know part of a filename. |
| `Space /` | Search text | You remember a string, error or function name. |
| `Space s` | Find symbol | You know a class or method name but its location is unclear. |
| `Space e` | Explorer | Toggle the tree. Use Enter to open a file or expand a folder. Press q in the tree to close it. |
| `Space b` | Buffers | Return to an open file. |
| `Space x` | Diagnostics | Find reported errors and warnings. |
| `Space d` | Diff | Preview the changed block under the cursor. |
| `Space i` | Line diagnostics | Read the issue under the cursor. |
| `Space m` | Manual | Open this file in a read-only editor tab. Use `:q` to close. |
| `Space h h` | Help tags | Search Neovim’s own documentation. |
| `Space v d` | Deleted lines | Toggle deleted-line display from `Gitsigns`. |
| `Space l` | Pick buffer | Choose a visible buffer by its letter. |
| `g d` | Definition | Inspect where a symbol is declared. |
| `g r` | References | Find callers and other uses of the symbol. |
| `g i` | Implementations | Inspect concrete implementations of an interface. |


`K` opens symbol documentation with a language server. `Space r n` renames a symbol where the server supports it and can edit multiple files. If symbol lookup has no results, try `Space /`. Save a file with `:w` and close its window with `:q`. If the editor reports outside changes, inspect unsaved edits before reloading.

### Changes from the previous layout

| Previous keys | Current keys | Reason |
| --- | --- | --- |
| `Ctrl+B g` for the picker | `Ctrl+B a` | Reserve `g` for Git and `a` for agents. |
| `Ctrl+B` for the file tree | `Space e` | The workspace owns `Ctrl+B`. In the tree use `Enter` to expand and `q` to close. |
| `Space e` for a line diagnostic | `Space i` | Keep the explorer available after a language server attaches. |
| `Space f f`, `Space g g`, `Space s s` | `Space f`, `Space /`, `Space s` | Find a file, text or a symbol. |
| `Space b b`, `Space e e`, `Space v c` | `Space b`, `Space x`, `Space d` | Switch buffers, list diagnostics or preview a change. |

## Delegate a task

**Name → agent → checkout → prompt → confirm.** Use `Ctrl+B t` in the project pane or run `desk task` in a Herdr shell. Enter a unique name such as `auth-tests`. Start it with a lowercase letter and use up to 32 lowercase letters, digits, underscores or hyphens. The default provider is `codex`. Type `claude` to choose Claude Code.

| Checkout choice | Result | Best use |
| --- | --- | --- |
| Press `Enter` | Create a Herdr workspace and Git worktree on `desk/NAME` at the current commit. Uncommitted and untracked files stay behind. | Independent implementation tasks in parallel |
| Type `here` | Open a new tab at the current path. The agent shares your actual files and local edits. | Inspect work in progress or work in an existing checkout |

The new worktree needs a Git repository with at least one commit. The task form shows the source commit or the shared path before launch. A worktree separates files and branches. Agent permissions, network access and shared services still depend on the agent and project configuration. No work is merged, committed or removed by the launcher.

### Command-line delegation

Named commands launch immediately. Omit the prompt to type it interactively. For multiline instructions, pipe plain text to a named task. Avoid including secrets in prompts, which are passed to Herdr as command arguments.

```sh
desk task auth-tests "Add expiry tests for refresh tokens. Run them and report failures."
desk task api-review --agent claude --here "Review local API changes. Report findings without editing."
desk send auth-tests "Check the exact expiry boundary too." --wait
```

The two tasks above have different checkouts. To have a reviewer inspect an agent’s uncommitted changes, run the review with `--here` **from the agent’s checkout**. A request to avoid editing is a prompt instruction. Use the provider’s permission controls for enforced limits.

| Command | Effect |
| --- | --- |
| `desk task --help` | Show launch options. |
| `desk agents` / `desk list` | Open the live dashboard or print a compact status list. |
| `desk read NAME --lines 80` | Read a recent snapshot. The default is 60 lines. |
| `desk focus NAME` | Switch to that agent’s live terminal. |
| `desk send NAME` | Enter a follow-up for an available agent. Working and blocked agents require attention in their own pane. |
| `desk wait NAME` | Observe a settled or blocked state for up to two minutes. |
| `--wait` on `task` or `send` | Observe the first settled or blocked state after submission. The agent can keep running after a timeout. |

Use the agent name or the pane ID shown by `desk list` for an existing agent. A name lasts for the live agent session. The branch and files remain after the process exits. Reusing a name does not overwrite a branch.

### Writing a useful prompt

**Goal → permitted files → constraints → checks → handoff.** Start with one implementation agent. Give a second agent an independent question or a separate checkout if it will also edit files.

> Trace how a refresh token reaches the authentication service. Cite the entry point, callers and relevant tests with file paths and line numbers. Leave the working tree unchanged. Flag any assumption you could not verify.

After you understand the scope, an implementation prompt can be more specific.

> Implement refresh-token rotation in the authentication package and its tests. Keep the public API unchanged. Stop and ask if a database migration is necessary. Run the package tests. Report changed files, checks and failures, and remaining risks. Leave changes uncommitted for review.

For parallel edits, a `Git worktree` gives each agent a separate checkout and branch. Verify the checkout with `pwd` and `git status --short --branch` before assigning work. Use `herdr worktree list` to see worktree workspaces. Separate checkouts can still share databases, ports and external services.

## Agent dashboard

Open `Ctrl+B d` or run `desk agents`. The dashboard refreshes about every two seconds. Blocked agents appear first. It shows the current session’s agents, selected checkout, local Git status and recent terminal output.

| Key | Dashboard action |
| --- | --- |
| `j`, `k` or arrows | Move down or up and preview that agent’s output. |
| `Enter` | Close the dashboard and focus the selected live agent pane. |
| `o` | Read up to 500 recent lines in `less`. Search with `/`, repeat with `n`, return with `q`. |
| `g` | Open `Lazygit` in the selected agent’s directory. Press `q` to return. Outside the dashboard, `Ctrl+B g` uses the focused pane. |
| `b` | Show blocked agents only. Press again for all agents. |
| `r` | Refresh immediately. |
| `q` or `Esc` | Close the dashboard and leave agents running. |

The changed-path count describes the local checkout. A clean checkout can still contain commits that differ from the base branch. The `done` state means the agent has settled. Inspect the diff and test results to assess the work.

## Read agent output

| Question | Where to look |
| --- | --- |
| Who needs input? | Open `Ctrl+B a`, then press `b` outside search. Focus the blocked agent and read its question. |
| What is happening live? | Focus the agent pane and zoom with `Ctrl+B z`. |
| Where did a command fail? | Enter copy mode with `Ctrl+B [`, then search for the failing command or error. |
| What did another agent just say? | In a shell, `herdr agent list` shows available targets. Use `herdr agent read TARGET --lines 50` with the selected target for a recent snapshot. |
| Did the task succeed? | Inspect the checkout and repeat the relevant checks. A status label alone cannot answer that question. |

A snapshot shows recent terminal output and may omit earlier details. For a useful handoff, ask for a concise summary of decisions, paths, evidence and unresolved questions.

## Review a change

In `Lazygit`, use the file list to select a path and inspect the diff. Press `?` for context-sensitive actions. Staging and discarding affect the actual checkout. For a second look, use `Space d` over an edited line in the editor.

Run these commands in the checkout where the agent worked.

| Command | What to check |
| --- | --- |
| `git status --short --branch` | Confirm the branch. Notice new files and distinguish pre-existing edits from the agent’s work. |
| `git diff --stat HEAD` | Check the scale and distribution of tracked changes against the current commit. |
| `git diff HEAD -- path/to/file` | Inspect staged and unstaged changes to a particular tracked file. Replace the example path. |
| `git diff --cached` | Check exactly what is staged for the next commit. |
| `git diff --check HEAD` | Look for whitespace errors and introduced conflict markers. |

Open untracked files separately. A normal `git diff` omits them. If the agent already committed changes, compare the branch with the agreed base using `git diff BASE...HEAD`, replacing `BASE` with the actual base ref. Follow the affected references in the editor, then run the repository’s documented checks. Decide which changes to accept only after reviewing the results.


## Troubleshooting

| Symptom | Remedy |
| --- | --- |
| `desk` is unknown | Run `~/.local/bin/desk help`. Start a new shell to load the configured path. |
| A launch says the task was not sent | Open `Ctrl+B a`, focus the named pane and finish the requested setup. When ready, use `desk send NAME` from a shell and enter the original task. |
| Prompt delivery is uncertain | Inspect `desk read NAME` or the live pane before sending again. A timeout can occur after delivery. |
| A name or branch exists | Use `desk send NAME` for an existing agent. Choose a different name for a new branch. |
| No agents appear | Check the current Herdr session and the dashboard’s blocked-only filter. Use `Ctrl+B a` to find ordinary shells or agents awaiting setup. |
| The wrong tool responds to `Ctrl+B` | Check the active tab. Use the first `Herdr` tab. Press `Ctrl+B Shift+R` to reload its configuration. |
| Old editor shortcuts still work | Open a new `Neovim` process after saving your work. Existing editors keep their previous mappings. |
| The popup shows the wrong directory | Confirm the active pane’s path. Run `desk git` or `desk files` from the intended directory. |
| The editor feels narrow | Close the tree with `Space e`, toggle the sidebar with `Ctrl+B b` or zoom the editor with `Ctrl+B z`. |

## Maintaining the manual

The launcher is `~/.local/bin/desk`. The workspace bindings live in `~/.config/herdr/config.toml`. Editor actions and their searchable menu share one table in `~/.config/nvim/lua/keys/terminal_os.lua`. Update the tables here after changing bindings. Use `desk help` for the standalone commands.

The agent controls live in `~/.local/lib/terminal-os/agents.py`. The pre-delegation launcher and Herdr configuration are backed up in `/Users/mini/.local/state/terminal-os/before-agents-SiEPfYG3`. Launch, prompt delivery, blocked-state handling and review were checked with a local stand-in agent in a disposable session. Provider authentication and real model responses were outside that test.

The first build was checked in a disposable `tmux` and `Herdr` workspace with a sample Git project. The previous configuration files are in `/Users/mini/.local/state/terminal-os/before-2LxkHE9j`. The existing outer tab bar and macOS window shortcuts are unchanged.

See the [Herdr keyboard guide for 0.9.5](https://github.com/herdrdev/herdr/blob/master/docs/versions/0.9.5/website/src/content/docs/keyboard.mdx) and [agent state documentation](https://herdr.dev/tui/docs/agents/) for application-specific details.

[[Terminal OS|К содержанию темы]]
