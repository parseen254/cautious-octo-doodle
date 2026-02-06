# Skill: Create Authenticated Route

## When to Use
Adding a new route that requires user authentication.

## Steps

### 1. Create Route File
Add `apps/web/src/routes/<route-name>.tsx`:

```typescript
import { createFileRoute, redirect } from '@tanstack/react-router'
import { getToken } from '~/lib/auth-server'

export const Route = createFileRoute('/my-route')({
  beforeLoad: async () => {
    const token = await getToken()
    if (!token) {
      throw redirect({
        to: '/auth/login',
        search: { redirect: '/my-route' },
      })
    }
  },
  component: MyRouteComponent,
})

function MyRouteComponent() {
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold">My Route</h1>
      {/* Protected content */}
    </div>
  )
}
```

### 2. Add SSR Data Loading (if needed)
```typescript
import { createFileRoute, redirect } from '@tanstack/react-router'
import { getToken, fetchAuthQuery } from '~/lib/auth-server'
import { api } from '~/convex/_generated/api'

export const Route = createFileRoute('/my-route')({
  beforeLoad: async () => {
    const token = await getToken()
    if (!token) {
      throw redirect({ to: '/auth/login' })
    }
  },
  loader: async () => {
    // Runs server-side for SSR, passes data to component
    return fetchAuthQuery(api.myData.list, {})
  },
  component: MyRouteComponent,
})

function MyRouteComponent() {
  const data = Route.useLoaderData()

  return (
    <div className="container mx-auto p-4">
      {data.map((item) => (
        <div key={item._id}>{item.name}</div>
      ))}
    </div>
  )
}
```

### 3. Add Real-time Updates (if needed)
After SSR hydration, switch to live Convex subscriptions:

```typescript
import { useQuery } from 'convex/react'
import { api } from '~/convex/_generated/api'

function MyRouteComponent() {
  // Initial data from SSR loader
  const loaderData = Route.useLoaderData()

  // Real-time data takes over after hydration
  const liveData = useQuery(api.myData.list, {})

  // Use live data when available, fall back to SSR data
  const data = liveData ?? loaderData

  return (
    <div className="container mx-auto p-4">
      {data.map((item) => (
        <div key={item._id}>{item.name}</div>
      ))}
    </div>
  )
}
```

### 4. Add to Navigation (if applicable)
Update sidebar or navigation component:

```typescript
import { Link } from '@tanstack/react-router'

<Link to="/my-route" className="nav-link">
  My Route
</Link>
```

### 5. Write E2E Test
Add to `apps/web/e2e/my-route.spec.ts` (follow `.github/skills/add-e2e-test.md`):

```typescript
import { test, expect } from '@playwright/test'

test('my-route redirects unauthenticated users to login', async ({ page }) => {
  await page.goto('/my-route')
  await expect(page).toHaveURL(/\/auth\/login/)
})

test('my-route shows content when authenticated', async ({ page }) => {
  // Sign up a fresh user
  const email = `test-${Date.now()}@example.com`
  await page.goto('/auth/signup')
  await page.getByLabel('Name').fill('Test User')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('TestPassword123!')
  await page.getByRole('button', { name: 'Sign Up' }).click()

  // Navigate to protected route
  await page.goto('/my-route')
  await expect(page.getByText('My Route')).toBeVisible()
})
```

### 6. Nested Routes
For nested authenticated sections (e.g., `/settings/profile`, `/settings/account`):

```
src/routes/settings/
  index.tsx          # /settings (with auth guard)
  profile.tsx        # /settings/profile
  account.tsx        # /settings/account
```

Put the auth guard in a layout route (`_layout.tsx`) or in each route's `beforeLoad`.

## Auth Functions Reference
| Function | Location | Purpose |
|----------|----------|---------|
| `getToken()` | `lib/auth-server.ts` | Check if user has valid session (SSR) |
| `fetchAuthQuery()` | `lib/auth-server.ts` | Fetch Convex query with auth (SSR) |
| `fetchAuthMutation()` | `lib/auth-server.ts` | Run Convex mutation with auth (SSR) |
| `useSession()` | `lib/auth-client.ts` | React hook for session state (client) |
| `signIn()` | `lib/auth-client.ts` | Trigger sign-in flow (client) |
| `signOut()` | `lib/auth-client.ts` | Sign out user (client) |

## Checklist
- [ ] Route file created with auth check in `beforeLoad`
- [ ] Redirects to `/auth/login` when unauthenticated
- [ ] Loader fetches data via `fetchAuthQuery` (if needed)
- [ ] Real-time updates via `useQuery` after hydration (if needed)
- [ ] Navigation updated (if applicable)
- [ ] E2E test added (redirect + authenticated access)
- [ ] Route works in dev: `pnpm dev:app`
- [ ] `pnpm typecheck` passes
