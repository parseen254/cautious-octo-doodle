# Skill: Create Authenticated Route

## When to Use
Adding a new route that requires user authentication.

## Steps

### 1. Create Route File
Add `apps/web/src/routes/my-route.tsx`:
```typescript
import { createFileRoute, redirect } from '@tanstack/react-router'
import { getToken } from '~/lib/auth-server'

export const Route = createFileRoute('/my-route')({
  beforeLoad: async () => {
    const token = await getToken()
    if (!token) {
      throw redirect({ 
        to: '/auth/login', 
        search: { redirect: '/my-route' } 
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

### 2. Add Data Loading (if needed)
```typescript
import { createFileRoute, redirect } from '@tanstack/react-router'
import { fetchAuthQuery } from '~/lib/auth-server'
import { api } from '~/convex/_generated/api'

export const Route = createFileRoute('/my-route')({
  beforeLoad: async () => {
    const token = await getToken()
    if (!token) {
      throw redirect({ to: '/auth/login' })
    }
  },
  loader: async () => {
    return fetchAuthQuery(api.myData.list, {})
  },
  component: MyRouteComponent,
})

function MyRouteComponent() {
  const data = Route.useLoaderData()
  
  return (
    <div>
      {data.map(item => (
        <div key={item._id}>{item.name}</div>
      ))}
    </div>
  )
}
```

### 3. Add Real-time Updates (if needed)
```typescript
import { useQuery } from 'convex/react'
import { api } from '~/convex/_generated/api'

function MyRouteComponent() {
  // Initial data from loader (SSR)
  const loaderData = Route.useLoaderData()
  
  // Real-time updates after hydration
  const liveData = useQuery(api.myData.list, {})
  
  const data = liveData ?? loaderData
  
  return (/* ... */)
}
```

### 4. Add to Navigation (if applicable)
Update `apps/web/src/components/Sidebar.tsx` or equivalent:
```typescript
<Link to="/my-route" className="nav-link">
  My Route
</Link>
```

### 5. Write E2E Test
Add test case to `e2e/my-route.spec.ts`:
```typescript
import { test, expect } from '@playwright/test'

test('my-route requires authentication', async ({ page }) => {
  await page.goto('/my-route')
  await expect(page).toHaveURL(/\/auth\/login/)
})

test('my-route shows content when authenticated', async ({ page }) => {
  // Login first
  await page.goto('/auth/login')
  await page.fill('[name="email"]', 'test@example.com')
  await page.fill('[name="password"]', 'password')
  await page.click('button[type="submit"]')
  
  await page.goto('/my-route')
  await expect(page.getByText('My Route')).toBeVisible()
})
```

## Checklist
- [ ] Route file created with auth check in `beforeLoad`
- [ ] Loader fetches data (if needed)
- [ ] Real-time updates configured (if needed)
- [ ] Navigation updated (if applicable)
- [ ] E2E test added
- [ ] Route works in dev: `pnpm dev:app`
