---
title: "Dotfiles: your setup as code"
description: Why and how to keep your macOS setup as code, from zsh startup files to coding-agent skills.
---

# Dotfiles: your setup as code

- Who has pasted a line into `.zshrc` from some install instructions and never looked at it again?
- If your laptop died today, how long until you're productive again?

______________________________________________________________________

## 1. The Unix philosophy

- Unix and its standards follow a minimalist design that has proven efficient over time
  - Programs do one job, and do it well (modularity)
  - Interfaces are text: transparent and interoperable
  - Everything is a file or a data stream: processes, devices, **config**
- Your environment is text files, so `git`, `diff`, `grep` and `ln` work on it
  - Diffable, reviewable, versioned. Git history explains why each line exists

## 2. What a dotfile is

- Plain-text config, hidden because the name starts with `.`
- [Origin](https://blog.cani.ne.jp/garden/a-history-of-the-ls-command.html): ls would list `.` and `..` in every single
  directory, clogging the output. This led to the introduction of the check to skip files starting with a dot, which
  inadvertently gave rise to "hidden files" (dotfiles) in Unix
- [Cross-Desktop Group (XDG)](https://www.freedesktop.org/): spec that defines where apps keep config, data and cache
  (`~/.config`, `~/.local/share`, `~/.cache`) instead of cluttering `$HOME`

## 3. Command line tools: zsh vs bash vs fish

- Portable Operating System Interface (POSIX): Unix standard written by IEEE for the shell, utilities and system APIs,
  so scripts run on any compliant Unix. macOS is a certified UNIX.
- bash: POSIX-compatible, but not POSIX-only
  - implements the POSIX shell specification but adds substantial extensions beyond it
- zsh: POSIX-compatible, interactively richer
  - its real distinguishing strength is interactive use - more powerful globbing patterns, superior tab completion, and
    highly customizable prompts
- fish: not POSIX-compatible, built for interactive use
  - autosuggestions, syntax highlighting, completions out of the box
  - own scripting syntax, so bash snippets from install docs often fail
  - zsh + oh-my-zsh: the common way to get the fish experience in zsh

## 4. Startup files on macOS

- zsh load order: `.zshenv` → `.zprofile` → `.zshrc` → `.zlogin`, then `.zlogout` on exit
  - `.zshenv`: every zsh, including scripts. Minimal env vars only, no output
  - `.zprofile`: login shells, before `.zshrc`. PATH, `brew shellenv`
  - `.zshrc`: interactive shells. Aliases, functions, prompt, completion, options
  - `.zlogin`: login shells, after `.zshrc`. Rarely needed
  - `.zlogout`: login shell exit. Cleanup
  - Each has a system twin in `/etc/` that runs first
- Every new Terminal or iTerm tab is a login shell, so `.zprofile` runs every time
  - login shell: the first shell of a session (new macOS tab, `ssh`). Typing `zsh` inside a shell or running a script is
    not one
- `/etc/zprofile` runs `path_helper`, which puts system dirs (`/usr/bin`, `/bin`) first and moves anything already in
  PATH to the end
  - Set Homebrew in `.zshenv` and `/usr/bin/git` wins over brew's `git`. Set it in `.zprofile` (runs after) and brew
    wins.
- Demo: `echo` in each file, open a new tab:

```console
$ zsh -l
.zshenv
.zprofile
.zshrc
.zlogin
```

## 5. History

- `HISTFILE`, `HISTSIZE` (memory) vs `SAVEHIST` (disk)
- `setopt SHARE_HISTORY INC_APPEND_HISTORY HIST_IGNORE_DUPS`
- `HIST_IGNORE_SPACE`: a leading space keeps a command (and its secrets) out of history
- Upgrades: Ctrl-R, `fzf`

## 6. Other dotfiles

- `.gitconfig`, `.ssh/config`, `.editorconfig`, `.npmrc`, `.tool-versions`

## 7. One Git identity per client

- Problem: consultants change clients often. A wrong author email or SSH key leaks identities between clients and
  personal accounts.
- Fix: choose identity by folder with `includeIf`

```text title="~/code/"
~/code/
  my-personal-project/
  <CLIENT FAKE NAME>/
  tw/
```

```ini title="~/.gitconfig"
[user]
  name = Your Name
  email = you@personal.dev

[include]
	path = ~/.config/git/custom/config
```

```ini title="~/.config/git/custom/config"
[includeIf "gitdir:~/code/<CLIENT FAKE NAME>/"]
  path = ~/code/<CLIENT FAKE NAME>/.gitconfig
```

```ini title="~/code/<CLIENT FAKE NAME>/.gitconfig"
[user]
  email = you@acme.com
  signingkey = ~/.ssh/id_ed25519_acme.pub
[core]
  sshCommand = ssh -i ~/.ssh/id_ed25519_acme -o IdentitiesOnly=yes
```

- Trailing `/` in `gitdir:` matches everything below the folder
- `IdentitiesOnly=yes` stops ssh-agent offering the wrong key first
- Verify:
  ```shell
  git config --show-origin user.email
  # or
  for key in user.name user.email user.signingkey commit.gpgsign tag.gpgsign core.sshCommand core.hooksPath; do
    git config get --show-origin --show-names "${key}";
  done
  ```
- Gotcha: `includeIf gitdir` does not apply during `git clone` (repo does not exist yet). For the first clone use an SSH
  host alias (`Host github-acme` in `~/.ssh/config`) or `GIT_SSH_COMMAND`.
- Onboarding a client: create the client's folder, add a git config include file, generate a client SSH key and register
  it on their Git host
- Rolling off: delete the folder, the include file and the key (and revoke the key on their host)
- Confidentiality:
  1. If you happen to be sharing your screen, you don't need to worry about folder name
  2. client names and emails stay out of a public repo. Private repo or git-ignored `clients/` folder, track only a
     template.

## 8. Why bother

- Recovery, reproducibility, consistency across machines
- Not my idea: engineers have versioned and shared dotfiles for decades
- Learning: reading other engineers' dotfiles is underrated
  1. Understand your own shell
  2. Less time on your own setup
  3. A pattern to standardize team onboarding

## 9. Good practices

- No secrets in the repo: git-ignored `.zshrc.local`, 1Password CLI, fnox
- Comment the why, not the what, if possible extract
- Idempotent bootstrap script (safe to rerun)
- Separate responsibility (do not mix your config with clients)
- Adopt others' ideas one piece at a time, never fork blindly
  - it's your setup, you should understand it

## 10. Linking files into `$HOME`: Stow

- `ln -s` is one file at a time, by hand. `stow zsh` links a whole package by mirroring its tree into `$HOME`.
- Stow refuses to overwrite real files. `ln -sf` overwrites silently.
- `stow -D zsh` removes every link it created. With `ln` you hunt them down.
- `stow -n -v`: dry run
- Idempotent, fits a bootstrap script
- Alternatives: bare repo, chezmoi, yadm

## 11. Software as dependencies

- Same idea as `package.json`, applied to your machine
- `Brewfile`: CLIs (`brew`), GUI apps and browsers (`cask`), App Store (`mas`)
- `brew bundle dump` to capture, `brew bundle` to install
- SDKs and runtimes: `mise` or `asdf`
- Even macOS configs (Dock, key repeat, Finder) can be versioned

## 12. Onboarding a new machine

- 1Password (setup ssh agent )
- `git clone …`
- Run your install command (`./install.sh` or `make install` or whatever fits your taste)
- Xcode CommandLineTools → Homebrew → `brew bundle` → `stow` → runtimes → macOS defaults
- The same repo can set up servers, VMs, devcontainers. GitHub Codespaces can apply your dotfiles repo automatically.

## 13. Call to action

- Start today: `git init`, add `.zshrc`, `brew bundle dump`, push.

______________________________________________________________________

## 14. The same idea for coding agents (opencode)

- Harness: the tool that runs the model with your files, shell and config (opencode, Claude Code, Codex)
  - not a new idea: pre-commit hooks, CI/CD pipelines and DevOps practices have harnessed humans to quality standards
    for years. Coding agents get the same treatment
- Skill: a folder with a `SKILL.md` (plus optional scripts), loaded on demand for a task
- opencode follows XDG (back to slide 2). Global config in `~/.config/opencode/`:
  - `opencode.json`: model, `permissions`, MCP servers (`mcp.servers`), `plugins`
  - `AGENTS.md`: global instructions
  - `agents/`, `commands/`, `skills/`: custom agents, slash commands, skills
- All text, so one more Stow package: `opencode/.config/opencode/...`
- Brewfile installs the CLI
- Never commit credentials: auth lives under `~/.local/share/opencode/`

## 15. Third-party skills and plugins

- Treat as dependencies: declared in config, pinned, installed by bootstrap
- Review before installing: instructions plus scripts running with your permissions
- Gate what you don't trust: most harnesses let a skill run as allow, ask, or deny

## 16. `.agents`: write once, use in any harness

- SKILL.md is an open standard
- opencode reads `~/.config/opencode/skills`, `~/.claude/skills` and `~/.agents/skills`
- Codex reads `.agents/skills` from the working directory up to the repo root, and `~/.agents/skills`
- Keep your skills in `~/.agents/skills/` (one Stow package), not a tool-specific folder. Switching or mixing harnesses
  gets cheap.
- `AGENTS.md` does the same for instructions, at repo root. Global location differs per tool; one Stow package can
  symlink it into each
  - `AGENTS.md` is standing guidance (checks to run before merging), a skill is a workflow invoked for a task
- Caveat: same files does not mean same interpretation. Test each skill in every harness you use.
  - techniques: evals per harness, and moving steps into deterministic scripts the skill calls

## 17. Our own skills

- `write-user-story`: role, goal, value, INVEST check, Given/When/Then acceptance criteria
- `write-adr`: draft of context, options, trade-offs, consequences, for team review
- Trunk-based development: the defaults assume feature branches
  - models, public skills and harnesses lean toward branch, worktree, PR (e.g. superpowers `using-git-worktrees`,
    `finishing-a-development-branch`)
  - override in layers: `AGENTS.md` asks, harness permissions and hooks enforce, git hooks enforce for everyone
  - prefer deterministic over instructions: when a rule can be a script, test, static analysis check or git hook, make
    it one
- Where skills live: client-specific in the client repo, generic workflows in a shared team skills repo
- Demo: tour `agents-dotfiles` (skills, AGENTS.md, hooks, tests), then `write-user-story` on a rough idea
  - https://github.com/leonardobazico/agents-dotfiles
- Dotfiles are meant to be forked. So are workflows.

______________________________________________________________________

## References

- Unix users shared rc files on mailing lists and Usenet for decades: https://arxiv.org/abs/2501.18555
- 2010: Zach Holman, "Dotfiles Are Meant to Be Forked". He had forked Ryan Bates' dotfiles first.
  - https://zachholman.com/2010/08/dotfiles-are-meant-to-be-forked/
  - https://github.com/holman/dotfiles
- 2012: dotfiles.github.io, the unofficial guide to dotfiles on GitHub: https://dotfiles.github.io
- Rob Pike, "A lesson in shortcuts" (archived):
  https://web.archive.org/web/20190217232242/https://plus.google.com/+RobPikeTheHuman/posts/R58WgWwN9jp
- MIT Missing Semester lecture on dotfiles, warns against copying configs blindly:
  https://missing.csail.mit.edu/2019/dotfiles
