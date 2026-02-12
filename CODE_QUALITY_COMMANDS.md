# Code Quality Quick Reference

## 🚀 Quick Setup

```bash
# Run the setup script
setup-code-quality.bat

# Or manually install
npm install --save-dev @typescript-eslint/eslint-plugin @typescript-eslint/parser eslint prettier
```

## 📝 Daily Commands

### Check Everything

```bash
npm run lint              # Check for code issues
npm run format:check      # Check code formatting
npm run type-check        # Check TypeScript types
npm test                  # Run tests
```

### Fix Issues

```bash
npm run lint:fix          # Auto-fix linting issues
npm run format            # Auto-format all code
```

### Individual Projects

```bash
# Backend
cd backend
npm run lint
npm run lint:fix
npm run format
npm run type-check

# Frontend
cd frontend
npm run lint
npm run lint:fix
npm run format
npm run type-check
```

## 🎯 Before Committing

```bash
# Run all checks
npm run type-check && npm run lint && npm run format:check && npm test

# Or fix everything first
npm run format && npm run lint:fix && npm test
```

## 🛠️ VSCode Shortcuts

- `Shift+Alt+F` - Format current file
- `Ctrl+.` - Quick fix (ESLint suggestions)
- `F8` - Go to next error/warning
- `Shift+F8` - Go to previous error/warning

## 📊 What Each Command Does

| Command                | What It Does                             |
| ---------------------- | ---------------------------------------- |
| `npm run lint`         | Checks code for errors and bad patterns  |
| `npm run lint:fix`     | Automatically fixes linting issues       |
| `npm run format`       | Formats all code with Prettier           |
| `npm run format:check` | Checks if code is formatted correctly    |
| `npm run type-check`   | Checks TypeScript types without building |
| `npm test`             | Runs all tests                           |

## 🔧 Configuration Files

| File                     | Purpose                     |
| ------------------------ | --------------------------- |
| `.eslintrc.json`         | ESLint rules (root)         |
| `backend/.eslintrc.json` | Backend ESLint rules        |
| `.prettierrc.json`       | Prettier formatting rules   |
| `.editorconfig`          | Editor settings             |
| `.vscode/settings.json`  | VSCode auto-format settings |
| `tsconfig.json`          | TypeScript configuration    |

## ⚡ Auto-Format on Save

VSCode is configured to:

- ✅ Format on save (Prettier)
- ✅ Fix ESLint errors on save
- ✅ Organize imports on save

Just save your file (`Ctrl+S`) and it's automatically formatted!

## 🐛 Common Issues

### ESLint not working?

```bash
# Reload VSCode
Ctrl+Shift+P -> "Reload Window"
```

### Prettier not formatting?

```bash
# Check default formatter
Ctrl+Shift+P -> "Format Document With..." -> "Prettier"
```

### TypeScript errors?

```bash
# Restart TypeScript server
Ctrl+Shift+P -> "TypeScript: Restart TS Server"
```

## 📋 Code Quality Checklist

Before pushing to GitHub:

- [ ] `npm run type-check` passes
- [ ] `npm run lint` shows no errors
- [ ] `npm run format:check` passes
- [ ] `npm test` passes
- [ ] No `console.log` in production code
- [ ] No commented-out code

## 🎨 Coding Standards

### Good ✅

```typescript
const userName = 'John';
const isActive = true;

interface User {
  id: number;
  name: string;
}

const getUser = async (id: number): Promise<User> => {
  // Implementation
};
```

### Bad ❌

```typescript
var userName = 'John'; // Use const/let
let isActive = true; // Missing semicolon

interface user {
  // Should be PascalCase
  id: any; // Avoid 'any'
  name: string;
}

const getUser = async (id) => {
  // Missing type annotations
  // Implementation
};
```

## 🔄 Git Workflow with Quality Checks

```bash
# 1. Make changes
# ... edit files ...

# 2. Format and fix
npm run format
npm run lint:fix

# 3. Check everything
npm run type-check
npm test

# 4. Commit
git add .
git commit -m "feat: add new feature"

# 5. Push
git push
```

## 📚 Learn More

- Full documentation: `CODE_QUALITY_SETUP.md`
- TypeScript: https://www.typescriptlang.org/docs/
- ESLint: https://eslint.org/docs/latest/
- Prettier: https://prettier.io/docs/en/
