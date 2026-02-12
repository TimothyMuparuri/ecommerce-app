# Quick Git Commands Reference

## Initial Setup (One Time Only)

```bash
# 1. Initialize git repository
git init

# 2. Add all files
git add .

# 3. Check what will be committed (VERIFY no .env files!)
git status

# 4. Make first commit
git commit -m "Initial commit: Tech e-commerce platform"

# 5. Add GitHub remote (replace YOUR_USERNAME and YOUR_REPO_NAME)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# 6. Push to GitHub
git branch -M main
git push -u origin main
```

## Daily Workflow

```bash
# Check what changed
git status

# Add all changes
git add .

# Or add specific files
git add path/to/file

# Commit with message
git commit -m "Your descriptive message here"

# Push to GitHub
git push
```

## Before Every Commit - Safety Check

```bash
# 1. Check status
git status

# 2. Verify no sensitive files (should see NO .env files)
git status | findstr ".env"

# 3. Review changes
git diff

# 4. If all looks good, commit
git add .
git commit -m "Your message"
git push
```

## Useful Commands

```bash
# View commit history
git log --oneline

# View last 5 commits
git log --oneline -5

# See what changed in a file
git diff path/to/file

# Undo changes to a file (before commit)
git checkout -- path/to/file

# Remove file from staging (before commit)
git reset HEAD path/to/file

# Pull latest changes from GitHub
git pull origin main
```

## Branch Management

```bash
# Create new branch
git checkout -b feature/my-new-feature

# Switch to existing branch
git checkout main

# List all branches
git branch

# Delete branch
git branch -d feature/my-new-feature

# Push branch to GitHub
git push -u origin feature/my-new-feature
```

## Emergency: Accidentally Committed Sensitive File

```bash
# Remove from git but keep local file
git rm --cached path/to/sensitive/file

# Commit the removal
git commit -m "Remove sensitive file"

# Push to GitHub
git push

# Note: File is still in git history!
# For complete removal, see GitHub's guide on removing sensitive data
```

## Good Commit Message Examples

```bash
# Feature additions
git commit -m "Add user authentication with JWT"
git commit -m "Implement shopping cart functionality"

# Bug fixes
git commit -m "Fix product image upload error"
git commit -m "Resolve cart total calculation bug"

# Updates
git commit -m "Update README with installation instructions"
git commit -m "Improve error handling in checkout process"

# Refactoring
git commit -m "Refactor product repository for better performance"
git commit -m "Clean up unused imports in auth service"
```

## Configuration (One Time)

```bash
# Set your name
git config --global user.name "Your Name"

# Set your email
git config --global user.email "your.email@example.com"

# View configuration
git config --list
```

## Checking Remote

```bash
# View remote repositories
git remote -v

# Change remote URL
git remote set-url origin https://github.com/NEW_USERNAME/NEW_REPO.git
```

## .gitignore Not Working?

If you added files to .gitignore but they're still tracked:

```bash
# Remove all files from git cache
git rm -r --cached .

# Re-add all files (gitignore will now work)
git add .

# Commit
git commit -m "Fix gitignore"

# Push
git push
```

## Quick Reference

| Command                | Description         |
| ---------------------- | ------------------- |
| `git status`           | See what changed    |
| `git add .`            | Stage all changes   |
| `git commit -m "msg"`  | Commit with message |
| `git push`             | Push to GitHub      |
| `git pull`             | Pull from GitHub    |
| `git log`              | View history        |
| `git diff`             | See changes         |
| `git checkout -b name` | Create branch       |
| `git checkout name`    | Switch branch       |

---

**Pro Tip**: Always run `git status` before committing to verify what you're about to commit!
