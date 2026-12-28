## From a question to a reviewed change

**Explore the code → assign a bounded task → check the agent’s output → inspect the diff → run checks → decide what to keep.**

> [!info] Draft · 29 December 2026
> This manual describes a proposed coding workspace inside `Ghostty` on macOS. The **proposed shortcuts** are design choices. Use the **current shortcuts** for the existing setup. No new bindings have been applied.

## Quick start with the current setup

1. In the `Herdr` tab of `Ghostty`, change to the repository with `cd`. Run `git status --short --branch` to check the branch and identify any existing work. Run `nvim .` to open the project.
2. In `Neovim` normal mode, press `Space g g` and type a distinctive function name. Select a match with `Enter`. Use `g r` on a symbol to see its callers when a language server is attached.
3. Press `Ctrl+B`, release it, then press `v` to open a pane on the right. Check `pwd` and the branch in the new shell. Start `codex` or `claude` there.
4. Give the agent a concrete question. For a first pass, ask it to trace the function, cite files and lines, and leave files untouched. Use a read-only permission mode when enforced isolation matters.
5. Return to the editor with `Ctrl+B h`. To see the agent again, press `Ctrl+B g`, select its row, and press `Enter`. Use `Ctrl+B z` to enlarge the pane and repeat to restore the layout.
6. For an implementation task, review the changes and run the relevant checks in the agent’s checkout. See **Review a change**.

## Workspace layout

```text
Ghostty
└── Herdr workspace · project or worktree
    ├── Editor pane        Neovim · code and references
    ├── Agent pane         Codex or Claude Code · live output
    └── Shell pane         Git · tests · logs
```

Keep the editor in view and bring forward one conversation at a time. The sidebar tracks other agents. Open the lower shell when you need it. A small screen works well with a zoomed pane and the agent picker.

| Component | Purpose | Availability |
| --- | --- | --- |
| `Ghostty` | Hosts the terminal window, fonts and native clipboard shortcuts. | Installed |
| `tmux` | Supplies the current outer tab bar. Its prefix is `F12`. The other shell tabs sit outside `Herdr`. | Configured |
| `Herdr` | Groups projects, panes and agents. Keeps running sessions available after the client detaches. | Installed, both agent integrations current at inspection |
| `Yazi` | Run `yazi` to browse directories with previews. Press `q` to return to the shell. | Installed |
| `Neovim` | Read and edit files. `Telescope` searches, `Glance` shows code relationships, and `Gitsigns` previews individual changes. | Configured |
| `Codex CLI` and `Claude Code` | Investigate, implement or review a specific task in an interactive pane. | Installed |
| `Git` | Check the branch, inspect changes and isolate parallel edits with worktrees. | Installed |
| `Lazygit` | Proposed interactive file and hunk review. Use the Git commands below today. | Optional, not installed |

Keeping or simplifying the outer `tmux` layer is an open decision. Its customized tab bar is useful only if you regularly switch to the independent shells. Moving between `Herdr` panes already covers most coding tasks.

## Proposed shortcuts

**Remember two entry points.** Press `Ctrl+B` for the workspace or `Space` in `Neovim` normal mode for code. Then press `?` for a searchable list. A future help menu should show the remaining choices after a short pause and let you cancel with `Esc`.

This is the complete proposed first set of custom actions. The intention is to build this set from scratch while preserving familiar application defaults where they fit. Some sequences already work. The new menus and changed bindings still need implementation and testing.

### Workspace and agent actions

| Proposed keys | Action | What it does |
| --- | --- | --- |
| `Ctrl+B ?` | Help | Show workspace actions and search by name. Include a link to this manual. |
| `Ctrl+B w` | Workspaces | Choose a project or isolated checkout. |
| `Ctrl+B a` | Agents | Open the agent picker. Search by task name, branch or working directory. |
| `Ctrl+B c` | Create tab | Open a shell tab in the current workspace. |
| `Ctrl+B v` | Split right | Put an agent beside the editor. |
| `Ctrl+B -` | Split down | Put a shell below the focused pane. |
| `Ctrl+B h / j / k / l` | Focus pane | Move left, down, up or right. Each letter is a separate choice. |
| `Ctrl+B z` | Zoom | Expand the focused pane and repeat to restore the split. |
| `Ctrl+B [` | Read output | Enter scrollback. Use `/` to search earlier messages. |
| `Ctrl+B q` | Detach | Leave running sessions available for reattachment. |

### Editor actions

Press `Esc` to return to normal mode before using these keys. The proposed layout gives common searches a single letter after `Space`.

| Proposed keys | Action | When to use it |
| --- | --- | --- |
| `Space ?` | Editor help | Find a command by what you want to do. |
| `Space f` | Find file | You know part of a filename. |
| `Space /` | Search text | You remember a string, error or function name. |
| `Space s` | Find symbol | You know a class or method name but its location is unclear. |
| `Space e` | Explorer | Toggle the file tree without colliding with the workspace prefix. |
| `Space b` | Buffers | Return to an open file. |
| `Space x` | Diagnostics | Find reported errors and warnings. |
| `Space d` | Diff | Preview the changed block under the cursor. |
| `g d` | Definition | Inspect where a symbol is declared. |
| `g r` | References | Find callers and other uses of the symbol. |
| `g i` | Implementations | Inspect concrete implementations of an interface. |

Use explicit commands for starting an agent, sending a prompt, closing a workspace, staging, committing and discarding changes. They stay out of the first shortcut set so an accidental keypress cannot perform those actions.

## Current shortcuts

These are configuration and documentation findings, checked against `Herdr 0.9.5` and the local editor mappings. They have not been tested interactively. A space between keys means press them in sequence. A plus sign means hold the keys together. Uppercase letters such as `N` require `Shift`.

### Herdr

Press `Ctrl+B` before each action in this table. Use the first tab of the current launcher. In an outer `tmux` shell, these actions belong to a different layer.

| Next key | Current behavior |
| --- | --- |
| `?` | Show active bindings. Press `/` to filter. |
| `g` | Open the Go To picker for agents and terminals. |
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

| Keys today | What happens |
| --- | --- |
| `Space f f` / `Space g g` | Find a file or search repository text. |
| `Space s s` / `Space b b` | Search workspace symbols or list open buffers. |
| `Space e e` / `Space h h` | List diagnostics or search editor help tags. |
| `g d` / `g r` / `g i` | Show definitions, references or implementations through `Glance`. |
| `Space r n` | Rename the current symbol through the language server. This edits files. |
| `Space v c` / `Space v d` | Preview the current hunk or toggle display of deleted lines. |
| `Ctrl+B` | Configured for the file tree, but intercepted by `Herdr`. Use `:Neotree toggle last` and press `Enter` in the editor. |

If symbol navigation has no results, use `Space g g` to search text. Symbol lookup depends on an attached language server. For help with current mappings, run `:nmap <Space>` inside the editor.

## Delegate a task

**Goal → permitted files → constraints → checks → handoff.** Start with one implementation agent. Give a second agent an independent question or a separate checkout if it will also edit files.

> Trace how a refresh token reaches the authentication service. Cite the entry point, callers and relevant tests with file paths and line numbers. Leave the working tree unchanged. Flag any assumption you could not verify.

After you understand the scope, an implementation prompt can be more specific.

> Implement refresh-token rotation in the authentication package and its tests. Keep the public API unchanged. Stop and ask if a database migration is necessary. Run the package tests. Report changed files, checks and failures, and remaining risks. Leave changes uncommitted for review.

For parallel edits, a `Git worktree` gives each agent a separate checkout and branch. Verify the checkout with `pwd` and `git status --short --branch` before assigning work. Use `herdr worktree list` to see worktree workspaces. Separate checkouts can still share databases, ports and external services.

## Read agent output

| Question | Where to look |
| --- | --- |
| Who needs input? | Open `Ctrl+B g`, then press `b` outside search. Focus the blocked agent and read its question. |
| What is happening live? | Focus the agent pane and zoom with `Ctrl+B z`. |
| Where did a command fail? | Enter copy mode with `Ctrl+B [`, then search for the failing command or error. |
| What did another agent just say? | In a shell, `herdr agent list` shows available targets. Use `herdr agent read TARGET --lines 50` with the selected target for a recent snapshot. |
| Did the task succeed? | Inspect the checkout and repeat the relevant checks. A status label alone cannot answer that question. |

A snapshot shows recent terminal output and may omit earlier details. For a useful handoff, ask for a concise summary of decisions, paths, evidence and unresolved questions.

## Review a change

Run these commands in the checkout where the agent worked.

| Command | What to check |
| --- | --- |
| `git status --short --branch` | Confirm the branch. Notice new files and distinguish pre-existing edits from the agent’s work. |
| `git diff --stat HEAD` | Check the scale and distribution of tracked changes against the current commit. |
| `git diff HEAD -- path/to/file` | Inspect staged and unstaged changes to a particular tracked file. Replace the example path. |
| `git diff --cached` | Check exactly what is staged for the next commit. |
| `git diff --check HEAD` | Look for whitespace errors and introduced conflict markers. |

Open untracked files separately. A normal `git diff` omits them. If the agent already committed changes, compare the branch with the agreed base using `git diff BASE...HEAD`, replacing `BASE` with the actual base ref. Follow the affected references in the editor, then run the repository’s documented checks. Decide which changes to accept only after reviewing the results.

## Maintaining the manual

When implementing the keymap, test every shortcut from a fresh `Ghostty` window through the actual `tmux` and `Herdr` layers. Check the action, its exit keys and the help text. Update this page alongside the bindings, moving verified mappings into the current reference. Keep the quick start usable without memorizing shortcuts.

See the [Herdr keyboard guide for 0.9.5](https://github.com/herdrdev/herdr/blob/master/docs/versions/0.9.5/website/src/content/docs/keyboard.mdx) and [agent state documentation](https://herdr.dev/tui/docs/agents/) for application-specific details.

[[Terminal OS|К содержанию темы]]
