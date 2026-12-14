# Contributing to `@kanmon-hq/tollgate-ui`

**English** | [日本語](CONTRIBUTING.ja.md)

Thank you for considering contributing to **`@kanmon-hq/tollgate-ui`**!  
Bug reports, feature proposals, documentation improvements, and pull requests are welcome.

---

## Development Workflow

1. **Open an Issue**: Before starting work on a bug fix or new feature, check existing [GitHub Issues](https://github.com/kanmon-hq/tollgate-ui/issues) and open one to align on scope.
2. **Branching**: Branch off `main` using a descriptive prefix (`feature/<name>`, `fix/<desc>`, `docs/<topic>`, `refactor/<topic>`).
3. **Commit Messages**: Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat(console): ...`, `fix(client): ...`, `docs(readme): ...`, `chore(deps): ...`).

---

## Local Development Setup

### Prerequisites

- **Node.js**: `22+`
- **npm** (or compatible package manager)
- A running **Tollgate** backend on `http://localhost:8080` (optional for UI layout work, required for live API calls)

### Commands

```bash
# 1. Clone and install dependencies
git clone https://github.com/kanmon-hq/tollgate-ui.git
cd tollgate-ui
npm install

# 2. Configure local environment defaults (optional)
cp .env.example .env

# 3. Start Vite dev server (http://localhost:5173)
# Proxies /v1, /livez, /healthz -> http://localhost:8080
npm run dev

# 4. Run TypeScript type-checking and build ESM/UMD/.d.ts bundles
npm run build
```

---

## Engineering & Security Guidelines

1. **Shadow DOM Isolation**: Keep all component styles scoped within the custom element Shadow DOM via `src/styles/main.css` so host application CSS never leaks in or out.
2. **No Hardcoded Secrets**: Never hardcode admin tokens or credentials in source code. Use `.env` locally or runtime props / BFF proxy injection in production.
3. **Package Publishing Metadata**: Preserve `@kanmon-hq/tollgate-ui`, `repository.url`, and `publishConfig.registry` (`https://npm.pkg.github.com`) in `package.json`.
4. **Bilingual Documentation Sync**: `README.md` is the primary English reference. Keep `README.ja.md` (and `AGENTS.md` / `llms.txt` when public APIs or props change) synchronized.

---

## Pull Request Checklist

- [ ] Rebased on or merged with the latest `main` branch
- [ ] `npm run build` (`vue-tsc --noEmit && vite build`) passes with zero errors
- [ ] New or changed props, exports, and API client methods are reflected in `README.md`, `README.ja.md`, and `AGENTS.md`
- [ ] Commit messages follow Conventional Commits
