# Code Quality Setup Guide

This document explains the code quality tools and practices configured for this project.

## 🎯 Overview

Your project now has a comprehensive code quality setup including:

1. **TypeScript** - Type safety (already configured)
2. **ESLint** - Code linting and error detection
3. **Prettier** - Code formatting
4. **EditorConfig** - Consistent editor settings
5. **VSCode Settings** - IDE integration
6. **Git Hooks** - Pre-commit quality checks (optional)

## 📋 Current Status

### ✅ Already Configured

- **TypeScript (Strict Mode)**
  - Backend: Full strict mode with all checks enabled
  - Frontend: Strict mode enabled
  - Both have proper tsconfig.json files

- **Jest Testing**
  - Backend: Unit and integration tests
  - Frontend: Component and integration tests
  - Test coverage tracking configured

- **Basic ESLint**
  - Frontend: Via react-scripts (basic React linting)

### 🆕 Newly Added

- **Root ESLint Config** (`.eslintrc.json`)
- **Backend ESLint Config** (`backend/.eslintrc.json`)
- **Prettier Config** (`.prettierrc.json`)
- **EditorConfig** (`.editorconfig`)
- **VSCode Settings** (`.vscode/settings.json`)
- **VSCode Extensions** (`.vscode/extensions.json`)
- **NPM Scripts** for linting and formatting

## 🛠️ Installation

### Step 1: Install Dependencies

Run these commands to install the code quality tools:

```bash
# Root dependencies (ESLint + Prettier)
npm install --save-dev @typescript-eslint/eslint-plugin@^6.10.0 @typescript-eslint/parser@^6.10.0 eslint@^8.53.0 prettier@^3.1.0

# Backend dependencies
cd backend
npm install --save-dev @typescript-eslint/eslint-plugin@^6.10.0 @typescript-eslint/parser@^6.10.0 eslint@^8.53.0 prettier@^3.1.0

# Frontend dependencies (ESLint already included via react-scripts)
cd ../frontend
npm install --save-dev prettier@^3.1.0
```

### Step 2: Install VSCode Extensions (Recommended)

Open VSCode and install these extensions:

- ESLint (`dbaeumer.vscode-eslint`)
- Prettier (`esbenp.prettier-vscode`)
- EditorConfig (`editorconfig.editorconfig`)
- Error Lens (`usernamehw.errorlens`) - Shows errors inline
- Tailwind CSS IntelliSense (`bradlc.vscode-tailwindcss`)

Or press `Ctrl+Shift+P` and run: `Extensions: Show Recommended Extensions`

## 📝 Configuration Files

### ESLint Configuration

**Root `.eslintrc.json`** - Base configuration for TypeScript projects

```json
{
  "root": true,
  "parser": "@typescript-eslint/parser",
  "extends": ["eslint:recommended", "plugin:@typescript-eslint/recommended"],
  "rules": {
    "no-console": "warn",
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/no-explicit-any": "warn"
  }
}
```

**Backend `.eslintrc.json`** - Extends root config, allows console.log
**Frontend** - Uses react-scripts ESLint config (already configured)

### Prettier Configuration

**`.prettierrc.json`** - Consistent code formatting

- Single quotes for strings
- Semicolons required
- 2 space indentation
- 100 character line width
- LF line endings

### EditorConfig

**`.editorconfig`** - Works across all editors

- UTF-8 encoding
- LF line endings
- 2 space indentation
- Trim trailing whitespace
- Insert final newline

### VSCode Settings

**`.vscode/settings.json`** - Automatic formatting and linting

- Format on save enabled
- Auto-fix ESLint errors on save
- Auto-organize imports
- Prettier as default formatter

## 🚀 Usage

### NPM Scripts

Run these commands from the project root:

```bash
# Lint all code
npm run lint

# Lint and auto-fix issues
npm run lint:fix

# Format all code with Prettier
npm run format

# Check formatting without changing files
npm run format:check

# Type check (no compilation)
npm run type-check

# Run all quality checks
npm run lint && npm run format:check && npm run type-check
```

### Individual Project Scripts

**Backend:**

```bash
cd backend
npm run lint          # Check for linting errors
npm run lint:fix      # Fix linting errors
npm run format        # Format code
npm run type-check    # Check TypeScript types
```

**Frontend:**

```bash
cd frontend
npm run lint          # Check for linting errors
npm run lint:fix      # Fix linting errors
npm run format        # Format code
npm run type-check    # Check TypeScript types
```

## 🔍 What Each Tool Does

### TypeScript

- **Catches type errors** before runtime
- **Provides IntelliSense** in your editor
- **Documents code** through types
- **Prevents bugs** with strict null checks

### ESLint

- **Finds problematic patterns** in code
- **Enforces coding standards**
- **Catches common mistakes** (unused variables, missing returns)
- **Suggests best practices**

### Prettier

- **Formats code consistently**
- **Removes style debates** from code reviews
- **Saves time** with automatic formatting
- **Works with ESLint** (no conflicts)

### EditorConfig

- **Consistent settings** across different editors
- **Team collaboration** with same formatting
- **Works automatically** in most editors

## 📊 Code Quality Checks

### Before Committing

Always run these checks before committing:

```bash
# 1. Type check
npm run type-check

# 2. Lint check
npm run lint

# 3. Format check
npm run format:check

# 4. Run tests
npm test
```

### Automated Checks (Optional)

You can set up Git hooks to run these automatically. See the "Git Hooks Setup" section below.

## 🎨 Coding Standards

### TypeScript Rules

- ✅ Use `const` for variables that don't change
- ✅ Use `let` for variables that change
- ❌ Never use `var`
- ✅ Prefer explicit types for function parameters
- ✅ Use interfaces for object shapes
- ⚠️ Avoid `any` type (use `unknown` if needed)
- ✅ Enable strict null checks

### Code Style

- ✅ Single quotes for strings
- ✅ Semicolons at end of statements
- ✅ 2 spaces for indentation
- ✅ Max 100 characters per line
- ✅ Trailing commas in objects/arrays
- ✅ Arrow functions for callbacks

### Naming Conventions

- **Variables/Functions**: `camelCase`
- **Classes/Interfaces**: `PascalCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Files**: `camelCase.ts` or `PascalCase.tsx` (components)
- **Folders**: `lowercase` or `kebab-case`

## 🔧 Git Hooks Setup (Optional)

To automatically check code quality before commits, install Husky:

```bash
# Install Husky and lint-staged
npm install --save-dev husky@^8.0.0 lint-staged@^15.0.0

# Initialize Husky
npx husky install

# Add pre-commit hook
npx husky add .husky/pre-commit "npx lint-staged"
```

Create `.lintstagedrc.json`:

```json
{
  "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
  "*.{json,md}": ["prettier --write"]
}
```

This will:

- Run ESLint on staged TypeScript files
- Format code with Prettier
- Only process files you're committing

## 🐛 Troubleshooting

### ESLint Not Working

1. Check if ESLint extension is installed in VSCode
2. Reload VSCode window: `Ctrl+Shift+P` → "Reload Window"
3. Check output: `View` → `Output` → Select "ESLint"

### Prettier Not Formatting

1. Check if Prettier extension is installed
2. Verify default formatter: `Ctrl+Shift+P` → "Format Document With..." → "Prettier"
3. Check `.prettierrc.json` exists in root
4. Reload VSCode window

### Format on Save Not Working

1. Open VSCode settings: `Ctrl+,`
2. Search "format on save"
3. Ensure "Editor: Format On Save" is checked
4. Check `.vscode/settings.json` has `"editor.formatOnSave": true`

### ESLint and Prettier Conflicts

The configurations are set up to work together. If you see conflicts:

1. Run `npm run format` to format with Prettier
2. Run `npm run lint:fix` to fix ESLint issues
3. Prettier handles formatting, ESLint handles code quality

### TypeScript Errors in VSCode

1. Ensure you're using workspace TypeScript: `Ctrl+Shift+P` → "TypeScript: Select TypeScript Version" → "Use Workspace Version"
2. Restart TypeScript server: `Ctrl+Shift+P` → "TypeScript: Restart TS Server"

## 📈 Continuous Integration (CI)

For GitHub Actions, create `.github/workflows/quality.yml`:

```yaml
name: Code Quality

on: [push, pull_request]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm run install:all

      - name: Type check
        run: npm run type-check

      - name: Lint
        run: npm run lint

      - name: Format check
        run: npm run format:check

      - name: Test
        run: npm test
```

## 🎯 Best Practices

1. **Run linter before committing**

   ```bash
   npm run lint:fix
   ```

2. **Format code regularly**

   ```bash
   npm run format
   ```

3. **Fix TypeScript errors immediately**
   - Don't use `@ts-ignore` unless absolutely necessary
   - Use proper types instead of `any`

4. **Review ESLint warnings**
   - Warnings indicate potential issues
   - Fix them before they become bugs

5. **Keep dependencies updated**

   ```bash
   npm outdated
   npm update
   ```

6. **Use consistent naming**
   - Follow the naming conventions above
   - Be descriptive with variable names

7. **Write meaningful commits**
   ```bash
   git commit -m "fix: resolve cart calculation bug"
   git commit -m "feat: add user authentication"
   ```

## 📚 Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [ESLint Rules](https://eslint.org/docs/latest/rules/)
- [Prettier Options](https://prettier.io/docs/en/options.html)
- [EditorConfig](https://editorconfig.org/)
- [Conventional Commits](https://www.conventionalcommits.org/)

## 🔄 Updating Configuration

### Adding New ESLint Rules

Edit `.eslintrc.json` or `backend/.eslintrc.json`:

```json
{
  "rules": {
    "no-console": "error", // Change from "warn" to "error"
    "max-len": ["warn", { "code": 120 }] // Add new rule
  }
}
```

### Changing Prettier Settings

Edit `.prettierrc.json`:

```json
{
  "printWidth": 120, // Change from 100 to 120
  "singleQuote": false // Use double quotes
}
```

### Ignoring Files

Add to `.eslintignore`:

```
dist/
build/
node_modules/
*.config.js
```

Add to `.prettierignore` (already configured)

## ✅ Quality Checklist

Before pushing code to GitHub:

- [ ] Code compiles without TypeScript errors
- [ ] ESLint shows no errors (warnings are okay)
- [ ] Code is formatted with Prettier
- [ ] All tests pass
- [ ] No console.log statements in production code
- [ ] No commented-out code
- [ ] Meaningful variable and function names
- [ ] Code is documented where necessary

---

**Remember**: Code quality tools are here to help, not hinder. They catch bugs early and make collaboration easier!
