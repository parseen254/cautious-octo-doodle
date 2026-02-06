# Repository Guidelines

## Tech Stack
- **Frontend**: TanStack Start v1.120+ (file-based routing, SSR), React 19
- **Backend**: Convex self-hosted with PostgreSQL 16 (Docker)
- **Auth**: Better Auth v1.4.9 (pinned) via `@convex-dev/better-auth`
- **E2EE**: Signal-style end-to-end encryption (X3DH + Double Ratchet) via `libsodium-wrappers`
- **Data Fetching**: TanStack React Query v5 + Convex React hooks
- **Styling**: Tailwind CSS v3, `clsx` + `tailwind-merge` via `cn()` utility
- **Testing**: convex-test + vitest (backend unit), Playwright (E2E)
- **Monorepo**: pnpm workspaces (`apps/web` is the primary app)
- **Infrastructure**: Docker Compose (PostgreSQL, Convex backend, Convex dashboard)

## Project Architecture

```
root/                          # pnpm workspace root
├── apps/web/                  # TanStack Start frontend + Convex backend
│   ├── convex/                # Convex functions, schema, auth
│   │   ├── middleware/        # Auth guards (authenticatedQuery/Mutation)
│   │   ├── testing/           # Test fixtures & seed functions
│   │   └── _generated/        # ⚠️ Auto-generated — NEVER edit manually
│   ├── src/
│   │   ├── components/        # React components (auth/, chat/, common/)
│   │   ├── lib/               # Shared utilities (auth, crypto, convex client)
│   │   ├── routes/            # TanStack file-based routes
│   │   └── styles/            # Global CSS
│   └── e2e/                   # Playwright E2E tests
├── scripts/                   # Setup & seed scripts (bash)
├── .github/
│   ├── skills/                # Reusable agent task templates
│   └── workflows/             # CI/CD (GitHub Actions)
└── docker-compose.yml         # Self-hosted Convex + PostgreSQL
```

### Key Files
| File | Purpose |
|------|---------|
| `apps/web/convex/schema.ts` | Database schema (8 tables, E2EE + chat) |
| `apps/web/convex/auth.ts` | Better Auth config with user sync triggers |
| `apps/web/convex/middleware/auth.ts` | `authenticatedQuery`, `authenticatedMutation` wrappers |
| `apps/web/convex/http.ts` | HTTP router (Better Auth route registration) |
| `apps/web/convex/convex.config.ts` | Convex app config with Better Auth component |
| `apps/web/src/lib/auth-client.ts` | Frontend auth client (`useSession`, `signIn`, `signUp`, `signOut`) |
| `apps/web/src/lib/auth-server.ts` | SSR auth utils (`getToken`, `fetchAuthQuery`, `fetchAuthMutation`) |
| `apps/web/src/lib/crypto.ts` | E2EE crypto operations (libsodium) |
| `docker-compose.yml` | PostgreSQL 16, Convex backend, Convex dashboard |

## Environment Setup

### Prerequisites
- Node.js ≥20, pnpm ≥9
- Docker & Docker Compose

### Local Development
```bash
pnpm install                  # Install all workspace dependencies
pnpm dev                      # Start Docker + app (http://localhost:3000)
pnpm dev:app                  # App only (assumes Docker running)
```

### Key URLs (Local)
| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| Convex Backend | http://localhost:3210 |
| Convex Site (HTTP actions) | http://localhost:3211 |
| Convex Dashboard | http://localhost:6791 |
| PostgreSQL | localhost:5432 |

### Environment Variables
| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_CONVEX_URL` | `http://localhost:3210` | Convex backend URL |
| `VITE_CONVEX_SITE_URL` | `http://localhost:3211` | Convex HTTP actions URL |
| `VITE_SITE_URL` / `SITE_URL` | `http://localhost:3000` | App origin (used by Better Auth) |

### Useful Commands
```bash
pnpm test:once                # Run all unit tests (vitest)
pnpm test:e2e                 # Run Playwright E2E tests
pnpm typecheck                # TypeScript type checking
pnpm lint                     # ESLint across workspace
pnpm docker:reset             # Nuke database & restart Docker
pnpm convex:dev               # Run Convex dev server (schema push)
pnpm seed                     # Seed database with test data
```

## MCP Tool Usage

### Context7 (Documentation Lookup)
- Auto-invoke for any library/API documentation needs
- Library IDs:
  - `/convex/convex` — Convex functions, schema, queries, mutations
  - `/tanstack/start` — File-based routing, SSR, loaders
  - `/tanstack/react-query` — Data fetching, cache management
  - `/microsoft/playwright` — E2E testing
- For Better Auth: search Supabase docs or use `better-auth` npm docs
- Always specify versions: "Convex 1.17+", "better-auth 1.4.9", "React 19"

### Sequential Thinking
Use extended reasoning for:
- Architecture decisions affecting multiple files
- Debugging frontend ↔ backend interaction issues
- Refactors touching >5 files
- Security-sensitive auth/permission logic
- Complex database schema migrations
- Any changes to E2EE/crypto code

## Sub-Agent Delegation (Codex/Multi-Agent Systems)

### When to Spawn Explorer Agents
- Locating usages of a symbol across codebase
- Understanding how a feature is implemented end-to-end
- Reviewing code sections for security issues
- Assessing impact of schema or auth changes

### When to Spawn Worker Agents
- Implementing isolated feature components
- Fixing tests or bugs in specific modules
- Splitting large refactors into independent chunks
- Writing new skill templates

### Delegation Rules
- Explicitly assign file/responsibility ownership to workers
- Tell workers they are not alone—ignore edits by others
- Spawn multiple explorers in parallel when useful
- Wait for all explorer results before proceeding
- Always include the relevant AGENTS.md content when delegating

## Human Collaboration Protocol

### Pause for Review When:
- Adding/modifying database schema (`schema.ts`)
- Changing auth/authorization logic (`auth.ts`, `middleware/auth.ts`)
- Modifying `docker-compose.yml` or CI workflows
- Creating new HTTP actions in `http.ts`
- Changing E2EE/crypto code (`crypto.ts`, `keys.ts`, `sessions` table)
- Deleting files or removing features

### Handoff Conventions
- Flag uncertainty: `// TODO(human): <question>`
- Mark incomplete: `// WIP: <description>`
- Run `pnpm test:once` before marking complete
- Run `pnpm typecheck` to validate types
- Summarize changes in <10 lines unless complexity warrants more

### Ownership Boundaries
- **Freely modify**: `*.test.ts`, `components/`, `routes/`, `e2e/`
- **Ask before modifying**: `schema.ts`, `auth.ts`, `auth.config.ts`, `docker-compose.yml`, `http.ts`
- **Require approval**: `.github/workflows/`, `AGENTS.md`, `.github/skills/`, `crypto.ts`

## Security & E2EE Guidelines

### Critical: Do Not Break Crypto
- This app implements **Signal-style E2EE** (X3DH key exchange + Double Ratchet)
- Tables involved: `identity_keys`, `prekeys`, `signed_prekeys`, `sessions`
- Functions in `keys.ts` handle key management — treat as security-critical
- **Never** log, expose, or store unencrypted private keys
- **Never** modify crypto code without understanding the full protocol flow
- Use `libsodium-wrappers` for all crypto operations — never use Web Crypto API directly

### Auth Architecture
- Better Auth handles sessions and user management via Convex HTTP actions
- User sync: `auth.ts` triggers auto-create app `users` record on signup
- Auth identity: `ctx.auth.getUserIdentity()` returns `{ subject: "<Better Auth user ID>" }`
- Frontend: `useSession()` hook from `lib/auth-client.ts`
- SSR: `getToken()` from `lib/auth-server.ts` for route guards
- Auth guards: `authenticatedQuery` / `authenticatedMutation` wrappers in `middleware/auth.ts`
- Role checks: `requireChatMember()` / `requireChatAdmin()` for chat-level permissions

### Error Messages
Use consistent error messages for auth/permission failures:
- `"Unauthorized: You must be logged in"` — no valid session
- `"Forbidden: You are not a member of this chat"` — not a chat member
- `"Forbidden: You must be an admin of this chat"` — requires admin role

## Skills Registry

Reference `.github/skills/` directory for common task templates:
- `.github/skills/add-convex-table.md` — Adding new database tables
- `.github/skills/create-authenticated-route.md` — Protected route patterns
- `.github/skills/add-e2e-test.md` — Playwright test structure
- `.github/skills/add-convex-function.md` — Adding queries, mutations, actions
- `.github/skills/add-frontend-component.md` — React component creation

When performing these tasks, follow the skill template step-by-step.

## Code Standards

### TypeScript
- Strict mode enabled, no `any` types
- Prefer `type` over `interface`
- Absolute imports via `~/` alias (maps to `apps/web/src/`)
- Use `as const` assertions for fixture data

### Convex Functions
- Typed args with `v.object()`, `v.string()`, `v.id("tableName")`, etc.
- Always use `authenticatedQuery` / `authenticatedMutation` for protected endpoints
- Use `requireChatMember()` / `requireChatAdmin()` for chat-level access control
- One file per domain: `chats.ts`, `messages.ts`, `users.ts`, `keys.ts`
- Internal functions prefix with `internal`
- HTTP actions only in `http.ts`
- JSDoc for all public API functions

### Testing
- Every mutation/query needs a test (success + failure paths)
- Seed via `convex/testing/seed.ts` helper functions
- Fixtures in `convex/testing/fixtures.ts` — use `TEST_USERS`, `TEST_CHATS`, etc.
- Mock auth: `t.withIdentity({ subject: "auth-alice-123", name: "Alice" })`
- Assert errors: `.rejects.toThrowError("Unauthorized: ...")`

### React Components
- Use `cn()` from `lib/utils.ts` for className merging
- Prefer composition over prop drilling
- Colocate tests: `Button.tsx` + `Button.test.tsx`
- Use Convex `useQuery` / `useMutation` for server state
- Use React `useState` / `useReducer` for client state

## Anti-Patterns (Things to Avoid)

- **Do NOT edit `_generated/` files** — they are auto-generated by Convex
- **Do NOT use `mutation()` / `query()` directly** for protected endpoints — use `authenticatedMutation` / `authenticatedQuery`
- **Do NOT hardcode auth IDs** — use `TEST_USERS.alice.authId` from fixtures
- **Do NOT use `page.waitForTimeout()`** in E2E tests — use proper assertions
- **Do NOT store plaintext secrets** in version control or fixture files
- **Do NOT add state management libraries** — Convex + React state is sufficient
- **Do NOT use `interface`** — prefer `type` for consistency

## Database Schema Overview

| Table | Purpose | Key Indexes |
|-------|---------|-------------|
| `users` | User profiles synced with Better Auth | `by_authId`, `by_email` |
| `chats` | Chat rooms (direct, group, channel) | `by_type`, `by_lastMessage` |
| `messages` | Messages (plaintext + E2EE support) | `by_chat`, `by_sender` |
| `chat_members` | Membership & roles in chats | `by_chat`, `by_user`, `by_chat_user` |
| `identity_keys` | Long-term X25519 identity keys (E2EE) | `by_user`, `by_user_device` |
| `prekeys` | One-time pre-keys for session setup (E2EE) | `by_user`, `by_user_device`, `by_user_available` |
| `signed_prekeys` | Medium-term signed pre-keys (E2EE) | `by_user`, `by_user_device` |
| `sessions` | E2EE session state (Double Ratchet) | `by_local_user`, `by_pair` |

## File Naming
- Components: PascalCase (`ChatList.tsx`)
- Routes: kebab-case (`chat-room.tsx`)
- Convex functions: camelCase (`messages.ts`)
- Tests: `*.test.ts` (unit), `*.spec.ts` (E2E)
- Skills: kebab-case (`add-convex-table.md`)

## Commits
- Format: `type(scope): description`
- Types: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`
- Scope: feature area (`chat`, `auth`, `e2e`, `schema`, `crypto`, `ci`)
- Example: `feat(chat): add message pagination`
- Example: `fix(auth): handle expired session redirect`
- Example: `test(keys): add E2EE key rotation tests`
