# WORKFLOW

## Prereqs
- Git (latest)
- Node.js **20.19+** (or 22.12+) with npm
- GitHub access to this repo

## Clone
```bash
git clone https://github.com/bsourish/SER401_Group_Project.git
cd SER401_Group_Project
```

## Install deps & Husky
Do this once per machine (and again after deleting `node_modules`).
```bash
npm install   # enables Git hooks via Husky
```

Verify hooks:
```bash
git config --local --get core.hooksPath   # should print: .husky
```
Optional quick check on a feature branch (should exit 0):
```bash
sh .husky/pre-push
```

## Branch & PR
Do **not** push to `main` (pre-push hook may block it).  
Flow: create branch → commit → push → PR → review → merge.
```bash
git switch -c feature/<short-description>
git add -A
git commit -m "feat: <message>"
git push -u origin HEAD
```

## OS notes

### Windows
- Use **PowerShell** or **Git Bash**. Husky scripts run via **bash** (install Git for Windows).
- If you see “cannot spawn .husky/*”:
  ```powershell
  npm install
  git config --local core.hooksPath .husky
  ```

### macOS
- Use **Terminal/zsh**. If you use a GUI client, still run `npm install` once so Git sees the hooks.

**Line endings (both)** — hooks use LF (enforced via `.gitattributes`):
```
.husky/* text eol=lf
```

## What to commit
- ✅ `package.json`, `package-lock.json`, `.husky/**`, `.gitattributes`, `.gitignore`, source code
- ❌ `node_modules/` (ignored)

If `node_modules/` was staged by mistake:
```bash
git rm -r --cached node_modules
git commit -m "chore: remove node_modules from repo"
git push
```

## Common tasks
Update local `main` and branch from it:
```bash
git switch main
git pull --ff-only
git switch -c feature/<new-task>   # or: git switch <existing-branch>
git rebase main
```

**“Push to main blocked”** — you’re on `main`; create a feature branch:
```bash
git switch -c feature/<short-description>
git push -u origin HEAD
```
