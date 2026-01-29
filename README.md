# TanStack Start + Convex Self-Hosted Chat Application

A real-time chat application built with TanStack Start, Convex (self-hosted), and Better Auth.

## Features

- 🔐 **Authentication** - Email/password auth with Better Auth
- 💬 **Real-time Chat** - Direct messages, group chats, and channels
- 🚀 **Self-hosted** - Convex backend with PostgreSQL
- ⚡ **Reactive** - Real-time updates via Convex subscriptions
- 🧪 **Tested** - Unit tests with convex-test, E2E with Playwright

## Tech Stack

- **Frontend**: TanStack Start (React + SSR)
- **Backend**: Convex (self-hosted)
- **Database**: PostgreSQL 16
- **Auth**: Better Auth (@convex-dev/better-auth)
- **Styling**: Tailwind CSS
- **Testing**: Vitest + Playwright

## Prerequisites

- Node.js 20+
- pnpm 9+
- Docker & Docker Compose

## Quick Start

```bash
# 1. Clone the repository
git clone <repository-url>
cd tanstack-convex-chat

# 2. Install dependencies
pnpm install

# 3. Start Docker services (PostgreSQL + Convex)
pnpm docker:up

# 4. Initialize Convex
pnpm convex:init

# 5. Start development
pnpm dev
```

The app will be available at:
- **Frontend**: http://localhost:3000
- **Convex Dashboard**: http://localhost:6791
- **Convex Backend**: http://localhost:3210

## Project Structure

```
.
├── apps/
│   └── web/                    # TanStack Start app
│       ├── src/
│       │   ├── components/     # React components
│       │   ├── lib/            # Utilities & auth
│       │   └── routes/         # File-based routes
│       ├── convex/             # Convex backend
│       │   ├── schema.ts       # Database schema
│       │   ├── auth.ts         # Better Auth setup
│       │   ├── chats.ts        # Chat functions
│       │   ├── messages.ts     # Message functions
│       │   └── middleware/     # Auth middleware
│       └── e2e/                # Playwright tests
├── scripts/                    # Helper scripts
├── skills/                     # AGENTS.md skill templates
├── docker-compose.yml          # Docker services
└── AGENTS.md                   # AI agent configuration
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Docker + frontend dev server |
| `pnpm dev:app` | Start only the frontend dev server |
| `pnpm build` | Build for production |
| `pnpm test` | Run unit tests in watch mode |
| `pnpm test:once` | Run unit tests once |
| `pnpm test:e2e` | Run Playwright E2E tests |
| `pnpm docker:up` | Start Docker services |
| `pnpm docker:down` | Stop Docker services |
| `pnpm docker:reset` | Reset Docker volumes and restart |
| `pnpm convex:dev` | Start Convex dev mode |
| `pnpm convex:deploy` | Deploy Convex functions |
| `pnpm seed` | Seed database with test data |

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# Convex
CONVEX_SELF_HOST_URL=http://localhost:3210
VITE_CONVEX_URL=http://localhost:3210

# Database
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=convex
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/convex

# Auth
BETTER_AUTH_SECRET=your-secret-key-here-min-32-chars
BETTER_AUTH_URL=http://localhost:3000
```

## Testing

### Unit Tests

Tests use `convex-test` to test Convex functions in isolation:

```bash
# Run in watch mode
pnpm test

# Run once with coverage
pnpm test:once
```

### E2E Tests

Tests use Playwright to test the full application:

```bash
# Run all E2E tests
pnpm test:e2e

# Run with UI
pnpm test:e2e --ui

# Run in headed mode
pnpm test:e2e --headed
```

## Architecture

### Authentication Flow

1. User signs up/in via Better Auth on the frontend
2. Better Auth stores session in HTTP-only cookies
3. Convex functions use `getAuthUserId()` to get current user
4. Auth middleware guards protected mutations/queries

### Real-time Chat

1. Frontend subscribes to messages via `useQuery(api.messages.list)`
2. User sends message via `useMutation(api.messages.send)`
3. Convex automatically pushes updates to all subscribers
4. UI updates instantly without polling

## AI Agent Configuration

This project includes `AGENTS.md` files that configure AI coding agents:

- **Root AGENTS.md** - Project-wide conventions and MCP tool usage
- **apps/web/AGENTS.md** - Frontend-specific patterns
- **apps/web/convex/AGENTS.md** - Backend-specific patterns
- **skills/** - Reusable task templates

### Using with AI Agents

AI agents should use:
- **Context7 MCP** for library documentation lookups
- **Sequential Thinking MCP** for complex multi-step tasks

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `pnpm test && pnpm test:e2e`
5. Submit a pull request

## License

MIT
