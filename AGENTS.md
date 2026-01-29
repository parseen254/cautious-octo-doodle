# Repository Guidelines

## Tech Stack
- **Frontend**: TanStack Start (file-based routing, SSR)
- **Backend**: Convex self-hosted with PostgreSQL
- **Auth**: Better Auth via @convex-dev/better-auth (v1.4.9 pinned)
- **Testing**: convex-test + vitest (backend), Playwright (E2E)

## MCP Tool Usage

### Context7 (Documentation Lookup)
- Auto-invoke for any library/API documentation needs
- Library IDs:
  - `/convex/convex` — Convex functions, schema, queries
  - `/tanstack/start` — Routing, SSR, loaders
  - `/convex-dev/better-auth` — Auth integration
  - `/microsoft/playwright` — E2E testing
- Always specify versions: "Convex 1.25+", "better-auth 1.4.9"

### Sequential Thinking
Use extended reasoning for:
- Architecture decisions affecting multiple files
- Debugging frontend + backend issues
- Refactors touching >5 files
- Security-sensitive auth/permission logic
- Complex database migrations

## Sub-Agent Delegation (Codex/Multi-Agent Systems)

### When to Spawn Explorer Agents
- Locating usages of a symbol across codebase
- Understanding how a feature is implemented
- Reviewing code sections for issues
- Assessing impact of potential changes

### When to Spawn Worker Agents
- Implementing isolated feature components
- Fixing tests or bugs in specific modules
- Splitting large refactors into independent chunks

### Delegation Rules
- Explicitly assign file/responsibility ownership to workers
- Tell workers they are not alone—ignore edits by others
- Spawn multiple explorers in parallel when useful
- Wait for all explorer results before proceeding

## Human Collaboration Protocol

### Pause for Review When:
- Adding/modifying database schema
- Changing auth/authorization logic
- Modifying docker-compose.yml or CI workflows
- Creating new HTTP actions
- Deleting files or removing features

### Handoff Conventions
- Flag uncertainty: `// TODO(human): <question>`
- Mark incomplete: `// WIP: <description>`
- Run `pnpm test:once` before marking complete
- Summarize changes in <10 lines unless complexity warrants more

### Ownership Boundaries
- Freely modify: `*.test.ts`, `components/`, `routes/`
- Ask before modifying: `schema.ts`, `auth.ts`, `docker-compose.yml`
- Require approval: `.github/workflows/`, `AGENTS.md`, `skills/`

## Skills Registry

Reference `skills/` directory for common task templates:
- `skills/add-convex-table.md` — Adding new database tables
- `skills/create-authenticated-route.md` — Protected route patterns
- `skills/add-e2e-test.md` — Playwright test structure

When performing these tasks, follow the skill template step-by-step.

## Code Standards

### TypeScript
- Strict mode, no `any` types
- Prefer `type` over `interface`
- Absolute imports via `~/` alias

### Convex Functions
- Typed args with `v.object()`
- Auth guards via middleware pattern
- JSDoc for public API functions

### Testing
- Every mutation/query needs a test
- Seed via `convex/testing/seed.ts`
- Mock auth: `t.withIdentity({ name: "TestUser" })`

## File Naming
- Components: PascalCase (`ChatList.tsx`)
- Routes: kebab-case (`chat-room.tsx`)
- Convex: camelCase (`messages.ts`)
- Tests: `*.test.ts` suffix
- Skills: kebab-case (`add-convex-table.md`)

## Commits
- Format: `type(scope): description`
- Types: feat, fix, test, docs, refactor, chore
- Example: `feat(chat): add message pagination`
