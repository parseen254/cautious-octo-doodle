# TanStack Start Guidelines

## Context7 Libraries
- `/tanstack/start` for routing/SSR
- `/tanstack/react-query` for data fetching
- `/convex/convex` for Convex React hooks

## Routing
- File-based in `src/routes/`
- Use `createFileRoute` for type safety
- Loaders: `convexClient.query()` for SSR
- Follow `skills/create-authenticated-route.md` for protected routes

## Components
- Colocate: `Button.tsx` + `Button.test.tsx`
- Use `cn()` for className merging (from `lib/utils.ts`)
- Prefer composition over prop drilling

## Auth Integration
- Use `authClient` from `lib/auth-client.ts`
- SSR auth checks via `getToken()` from `lib/auth-server.ts`
- Redirect unauthenticated users in `beforeLoad`, not component

## State Management
- Server state: Convex `useQuery` / `useMutation`
- Client state: React `useState` / `useReducer`
- No additional state library needed

## Styling
- Tailwind CSS for styling
- Use `className` prop, not inline styles
- Component variants via `class-variance-authority` if needed

## Sub-Agent Notes
- Component files are safe to modify in parallel
- Route files may have loader dependencies—check before changing
- Shared components in `components/ui/` need extra care
