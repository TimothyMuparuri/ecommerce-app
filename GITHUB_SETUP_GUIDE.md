# GitHub Setup Guide

This guide will help you push your Tech E-Commerce project to GitHub safely and securely.

## ⚠️ IMPORTANT: What's Protected

Your `.gitignore` file is configured to NEVER commit:

### Sensitive Files (NEVER commit these!)

- ✅ `.env` files (contain passwords, API keys, secrets)
- ✅ `backend/.env` (database password, JWT secret, EcoCash API key)
- ✅ `frontend/.env` (API URLs)
- ✅ `backend/.env.test` (test database credentials)

### Generated/Unnecessary Files

- ✅ `node_modules/` (dependencies - can be reinstalled)
- ✅ `dist/` and `build/` (compiled code - can be rebuilt)
- ✅ `logs/` (application logs)
- ✅ `uploads/` (user-uploaded images)
- ✅ `package-lock.json` (lock files)

### What WILL Be Committed

- ✅ `.env.example` files (templates without real credentials)
- ✅ Source code (`.ts`, `.tsx`, `.js`, `.jsx` files)
- ✅ Configuration files (`tsconfig.json`, `tailwind.config.js`, etc.)
- ✅ Documentation (`README.md`, etc.)
- ✅ `.gitkeep` files (to preserve empty directory structure)

## Step-by-Step GitHub Setup

### Step 1: Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `tech-ecommerce` (or your preferred name)
3. Description: "Full-stack e-commerce platform with React and Node.js"
4. Choose: **Public** or **Private**
5. ❌ DO NOT check "Initialize with README" (you already have one)
6. ❌ DO NOT add .gitignore (you already have one)
7. ❌ DO NOT add license yet
8. Click **"Create repository"**

### Step 2: Verify Your .gitignore is Working

Before committing anything, verify sensitive files are ignored:

```bash
# Check git status - .env files should NOT appear
git status
```

If you see `.env` files listed, STOP and contact support.

### Step 3: Initialize Git and Make First Commit

Run these commands in your project root directory:

```bash
# Initialize git repository (if not already done)
git init

# Add all files (gitignore will automatically exclude sensitive files)
git add .

# Check what will be committed (verify no .env files!)
git status

# Create your first commit
git commit -m "Initial commit: Tech e-commerce platform with React frontend and Node.js backend"
```

### Step 4: Connect to GitHub

Replace `YOUR_USERNAME` and `YOUR_REPO_NAME` with your actual GitHub username and repository name:

```bash
# Add GitHub as remote origin
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Verify remote was added
git remote -v

# Rename branch to main (if needed)
git branch -M main

# Push to GitHub
git push -u origin main
```

### Step 5: Verify on GitHub

1. Go to your repository on GitHub
2. Check that:
   - ✅ Source code is there
   - ✅ `.env.example` files are there
   - ❌ `.env` files are NOT there
   - ❌ `node_modules/` is NOT there
   - ❌ `uploads/` folder with images is NOT there

## Future Commits

After the initial setup, use these commands for future changes:

```bash
# Check what changed
git status

# Add specific files
git add path/to/file

# Or add all changes
git add .

# Commit with a message
git commit -m "Description of your changes"

# Push to GitHub
git push
```

## Common Git Commands

```bash
# View commit history
git log --oneline

# Create a new branch
git checkout -b feature/new-feature

# Switch branches
git checkout main

# Merge a branch
git merge feature/new-feature

# Pull latest changes
git pull origin main

# View differences
git diff

# Undo changes to a file
git checkout -- path/to/file

# Remove file from staging
git reset HEAD path/to/file
```

## Setting Up for Collaborators

If someone else wants to work on your project:

1. They clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
```

2. They create their own `.env` files:

```bash
# Backend
copy backend\.env.example backend\.env
# Then edit backend/.env with their own credentials

# Frontend
copy frontend\.env.example frontend\.env
# Then edit frontend/.env with their API URL
```

3. They install dependencies:

```bash
npm run install:all
```

4. They set up their local database:

```bash
createdb tech_ecommerce
cd backend
npm run migrate
npm run seed
```

## Troubleshooting

### Problem: Accidentally committed .env file

```bash
# Remove from git but keep local file
git rm --cached backend/.env
git rm --cached frontend/.env

# Commit the removal
git commit -m "Remove .env files from git"

# Push changes
git push
```

### Problem: Want to remove uploaded images from git

```bash
# Remove from git but keep local files
git rm --cached -r backend/uploads/products/*.jpg
git rm --cached -r backend/uploads/products/*.jpeg

# Commit the removal
git commit -m "Remove uploaded images from git"

# Push changes
git push
```

### Problem: Repository too large

Check what's taking up space:

```bash
git count-objects -vH
```

If `node_modules` or `uploads` were committed, you'll need to remove them from history (advanced - research BFG Repo-Cleaner or git filter-branch).

## Security Checklist

Before pushing to GitHub, verify:

- [ ] `.env` files are in `.gitignore`
- [ ] No passwords or API keys in code
- [ ] `.env.example` files have placeholder values only
- [ ] Database credentials are not hardcoded
- [ ] JWT secrets are not in code
- [ ] EcoCash API keys are not exposed
- [ ] Email passwords are not in code

## Best Practices

1. **Never commit sensitive data** - Always use environment variables
2. **Commit often** - Small, focused commits are better
3. **Write clear commit messages** - Describe what and why
4. **Use branches** - Create feature branches for new work
5. **Review before pushing** - Always check `git status` and `git diff`
6. **Keep .gitignore updated** - Add new sensitive files as needed
7. **Document changes** - Update README when adding features

## Additional Resources

- [GitHub Docs](https://docs.github.com)
- [Git Cheat Sheet](https://education.github.com/git-cheat-sheet-education.pdf)
- [Conventional Commits](https://www.conventionalcommits.org/)

## Need Help?

If you accidentally committed sensitive data:

1. **DO NOT** just delete it and commit again (it's still in history)
2. Follow GitHub's guide: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
3. Consider rotating any exposed credentials immediately

---

**Remember**: Once something is pushed to GitHub (especially public repos), consider it public forever. Always double-check before pushing!
