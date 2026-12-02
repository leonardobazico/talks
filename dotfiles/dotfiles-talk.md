# Dotfiles: your setup as code

Audience: software engineers, junior to principal, macOS users, consultants working with trunk-based development.

---

## 1. Hook

- "Who has pasted a line into `.zshrc` from some install instructions and never looked at it again?"
- "If your laptop died today, how long until you're productive again?"

## 2. The Unix philosophy

- Unix and its standards (POSIX) follow a minimalist design that has proven efficient over time
- Programs do one job, and do it well (modularity)
- Interfaces are text: transparent and interoperable
- Everything is a file or a data stream: processes, devices, config
- Bridge to the talk: your environment is text files, so `git`, `diff`, `grep` and `ln` work on it
- Speaker note: Doug McIlroy (Bell Labs) summarized the philosophy

## 3. What a dotfile is

- Plain-text config, hidden because the name starts with `.`
- Origin: `.` and `..` appeared in `ls` output, so Ken Thompson or Dennis Ritchie added a test that skipped them. It skipped every name starting with a dot, and hidden files were born by accident.
- Rob Pike: Bell Labs Unix veteran, co-creator of Plan 9, UTF-8 and Go. He told this story in "A lesson in shortcuts".
- XDG: freedesktop.org spec that defines where apps keep config, data and cache (`~/.config`, `~/.local/share`, `~/.cache`) instead of cluttering `$HOME`

## 4. bash vs zsh vs fish

- POSIX: IEEE standard for the shell, utilities and system APIs, so scripts run on any compliant Unix. macOS is a certified UNIX.
- bash: everywhere. macOS still ships 3.2 because of GPLv3 licensing.
- zsh: macOS default since Catalina (2019), mostly bash compatible
- fish: friendliest out of the box, not POSIX
- Rule of thumb: write scripts in `sh`/`bash`, use whatever you like interactively

## 5. Startup files on macOS

- zsh load order: `.zshenv` → `.zprofile` → `.zshrc` → `.zlogin` → `.zlogout`
- Every new Terminal or iTerm tab is a login shell, so `.zprofile` runs every time
- `/etc/zprofile` runs `path_helper`, which reorders PATH. Put PATH and `brew shellenv` in `.zprofile`, not `.zshenv`.
- bash on macOS: `.bash_profile` is what runs, so source `.bashrc` from it
- One line on Linux: terminal emulators there usually open non-login shells
- Demo: `echo` in each file, open a new tab, watch the order

## 6. History

- `HISTFILE`, `HISTSIZE` (memory) vs `SAVEHIST` (disk)
- `setopt SHARE_HISTORY INC_APPEND_HISTORY HIST_IGNORE_DUPS`
- `HIST_IGNORE_SPACE`: a leading space keeps a command (and its secrets) out of history
- macOS surprise: Terminal keeps per-tab history in `~/.zsh_sessions`
- Upgrades: Ctrl-R, `fzf`, `atuin`

## 7. Other dotfiles

- `.gitconfig`, `.ssh/config`, `.editorconfig`, `.npmrc`, `.tool-versions`

## 8. One Git identity per client

- Problem: consultants change clients often. A wrong author email or SSH key leaks identities between clients and personal accounts.
- Fix: choose identity by folder with `includeIf`

```
~/code/
  personal/
  clients/acme/
  clients/globex/
```

`~/.gitconfig`:

```ini
[user]
  name = Your Name
  email = you@personal.dev
[includeIf "gitdir:~/code/clients/acme/"]
  path = ~/.config/git/clients/acme.gitconfig
```

`~/.config/git/clients/acme.gitconfig`:

```ini
[user]
  email = you@acme.com
  signingkey = ~/.ssh/id_ed25519_acme.pub
[core]
  sshCommand = ssh -i ~/.ssh/id_ed25519_acme -o IdentitiesOnly=yes
```

- Trailing `/` in `gitdir:` matches everything below the folder
- `IdentitiesOnly=yes` stops ssh-agent offering the wrong key first
- Verify: `git config --show-origin user.email`
- Gotcha: `includeIf gitdir` does not apply during `git clone` (repo does not exist yet). For the first clone use an SSH host alias (`Host github-acme` in `~/.ssh/config`) or `GIT_SSH_COMMAND`.
- Onboarding a client: add folder, include file, key
- Rolling off: delete those three. Nothing else changes.
- Confidentiality: client names and emails stay out of a public repo. Private repo or git-ignored `clients/` folder, track only a template.

## 9. It's all text

- Diffable, reviewable, versioned
- Git history explains why each line exists

## 10. Where the repo idea came from

- Unix users shared rc files on mailing lists and Usenet for decades
- 2010: Zach Holman, "Dotfiles Are Meant to Be Forked". He had forked Ryan Bates' dotfiles first.
  - https://zachholman.com/2010/08/dotfiles-are-meant-to-be-forked/
  - https://github.com/holman/dotfiles
- 2012: dotfiles.github.io, the unofficial guide to dotfiles on GitHub
  - https://dotfiles.github.io
- Rob Pike, "A lesson in shortcuts" (archived)
  - https://web.archive.org/web/20190217232242/https://plus.google.com/+RobPikeTheHuman/posts/R58WgWwN9jp
- MIT Missing Semester lecture on dotfiles, warns against copying configs blindly
  - https://missing.csail.mit.edu/2019/dotfiles

## 11. Why bother

- Recovery, reproducibility, consistency across machines
- Learning: reading other engineers' dotfiles is underrated
- Juniors: understand your own shell. Seniors: less time on setup. Principals: a pattern to standardize team onboarding.

## 12. Good practices

- No secrets in the repo: git-ignored `.zshrc.local`, 1Password CLI, keychain
- Modular files: `aliases.zsh`, `path.zsh`, `functions.zsh`
- Comment the why, not the what
- Idempotent bootstrap script (safe to rerun)
- Per-client Git identity (slide 8)
- Measure startup time: `zmodload zsh/zprof`
- Adopt others' ideas one piece at a time, never fork blindly

## 13. Tooling: Stow over plain `ln`

- `ln -s` is one file at a time, by hand. `stow zsh` links a whole package by mirroring its tree into `$HOME`.
- Stow refuses to overwrite real files. `ln -sf` overwrites silently.
- `stow -D zsh` removes every link it created. With `ln` you hunt them down.
- `stow -n -v`: dry run
- Idempotent, fits a bootstrap script
- Alternatives: bare repo, chezmoi, yadm

## 14. Software as dependencies

- Same idea as `package.json`, applied to your machine
- `Brewfile`: CLIs (`brew`), GUI apps and browsers (`cask`), App Store (`mas`), fonts
- `brew bundle dump` to capture, `brew bundle` to install
- SDKs and runtimes: `mise` or `asdf` with `.tool-versions`
- Editor extensions: `code --list-extensions`
- macOS settings: `defaults write` scripts (Dock, key repeat, Finder)

## 15. Onboarding a new machine

- `git clone … && ./install.sh`
- Xcode CLT → Homebrew → `brew bundle` → `stow` → runtimes → macOS defaults
- Same repo on servers, VMs, devcontainers. GitHub Codespaces can apply your dotfiles repo automatically.
- Demo: bootstrap a fresh macOS VM (Tart or UTM)

## 16. Call to action

- "Start today: `git init`, add `.zshrc`, `brew bundle dump`, push."
- Optional: a team starter template repo

---

## 17. The same idea for coding agents (opencode)

- opencode follows XDG (back to slide 3). Global config in `~/.config/opencode/`:
  - `opencode.json`: model, permissions, MCP servers (`mcp`), plugins (`plugin`)
  - `AGENTS.md`: global instructions
  - `agent/`, `command/`: custom agents and slash commands
- All text, so one more Stow package: `opencode/.config/opencode/...`
- Brewfile installs the CLI
- Never commit credentials: auth lives under `~/.local/share/opencode/`

## 18. Third-party skills and plugins

- Treat as dependencies: declared in `opencode.json`, pinned, installed by bootstrap
- Extra skill sources (team folders, URLs) via the `skills` array in `opencode.json`
- Per-skill permissions: `allow`, `ask`, `deny` (e.g. `"experimental-*": "ask"`)
- Review before installing: instructions plus scripts running with your permissions

## 19. `.agents`: write once, use in any harness

- SKILL.md is an open standard
- opencode reads `~/.config/opencode/skills`, `~/.claude/skills` and `~/.agents/skills`
- Codex reads `.agents/skills` from the working directory up to the repo root, and `~/.agents/skills`
- Cursor reads `.agents/skills` and `~/.agents/skills`
- Keep your skills in `~/.agents/skills/` (one Stow package), not a tool-specific folder. Switching or mixing harnesses costs nothing.
- `AGENTS.md` does the same for instructions
- Caveat: same files does not mean same interpretation. Test each skill in every harness you use.

## 20. Our own skills

- `write-user-story`: role, goal, value, INVEST check, Given/When/Then acceptance criteria
- `write-adr`: context, options, trade-offs, decision, consequences, in the team template
- Fit trunk-based development: output is a ticket or a doc, not a branch
- Versioned in the repo, shared through a team skills repo
- Closing line: "Dotfiles are meant to be forked. So are workflows."
