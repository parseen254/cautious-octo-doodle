# Skill: Add E2E Test

## When to Use
Adding Playwright end-to-end tests for a feature.

## Prerequisites
The full stack must be running: `pnpm dev` or `pnpm dev:app` (if Docker is already up).

## Steps

### 1. Identify Test Scope
Answer these questions:
- What user flow are we testing?
- What are the success criteria?
- What edge cases should be covered?
- Does this flow require authentication?

### 2. Create/Update Spec File
Add to `apps/web/e2e/<feature>.spec.ts`:

```typescript
import { test, expect } from '@playwright/test'

test.describe('Feature Name', () => {
  test('should do expected behavior', async ({ page }) => {
    // Arrange — set up the test state
    await page.goto('/route')

    // Act — perform the user action
    await page.getByRole('button', { name: 'Action' }).click()

    // Assert — verify the expected outcome
    await expect(page.getByText('Expected Result')).toBeVisible()
  })

  test('should handle error case', async ({ page }) => {
    await page.goto('/route')

    // Trigger error condition
    await page.getByRole('button', { name: 'Invalid Action' }).click()

    // Verify error message
    await expect(page.getByRole('alert')).toContainText('Error message')
  })
})
```

### 3. Handle Authentication (if needed)
Create unique users per test run to avoid conflicts:

```typescript
test.describe('Authenticated Feature', () => {
  let email: string

  test.beforeEach(async ({ page }) => {
    // Sign up a unique user per test run
    email = `test-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`
    await page.goto('/auth/signup')
    await page.getByLabel('Name').fill('Test User')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('TestPassword123!')
    await page.getByRole('button', { name: 'Sign Up' }).click()
    await page.waitForURL('/chat')  // or wherever signup redirects
  })

  test('authenticated user can access feature', async ({ page }) => {
    await page.goto('/protected-route')
    await expect(page.getByText('Protected Content')).toBeVisible()
  })
})
```

### 4. Add Page Object (for complex pages)
Create `apps/web/e2e/pages/<feature>.page.ts`:

```typescript
import { type Page, type Locator } from '@playwright/test'

export class FeaturePage {
  readonly page: Page
  readonly submitButton: Locator
  readonly inputField: Locator

  constructor(page: Page) {
    this.page = page
    this.submitButton = page.getByRole('button', { name: 'Submit' })
    this.inputField = page.getByLabel('Input')
  }

  async goto() {
    await this.page.goto('/feature')
  }

  async submitForm(value: string) {
    await this.inputField.fill(value)
    await this.submitButton.click()
  }
}
```

Use in tests:
```typescript
import { FeaturePage } from './pages/feature.page'

test('using page object', async ({ page }) => {
  const featurePage = new FeaturePage(page)
  await featurePage.goto()
  await featurePage.submitForm('test value')
  await expect(page.getByText('Success')).toBeVisible()
})
```

### 5. Handle Real-time Data (Convex)
This app uses Convex for real-time subscriptions. Data appears automatically
after mutations — no page refreshes needed:

```typescript
test('message appears in real-time', async ({ page }) => {
  // Send a message
  await page.getByPlaceholder('Type a message').fill('Hello!')
  await page.getByRole('button', { name: 'Send' }).click()

  // Message should appear without refresh (Convex subscription)
  await expect(page.getByText('Hello!')).toBeVisible({ timeout: 10000 })
})
```

### 6. Run Locally
```bash
# Run all E2E tests
pnpm test:e2e

# Run specific test file
pnpm test:e2e --grep "Feature Name"

# Run in headed mode (see browser)
pnpm test:e2e --headed

# Run with step-through debugger
pnpm test:e2e --debug

# Interactive UI mode
pnpm test:e2e --ui
```

## Selector Priority (best → worst)
| Priority | Method | Example | Use When |
|----------|--------|---------|----------|
| 1st | `getByRole` | `getByRole('button', { name: 'Submit' })` | Always prefer — most accessible |
| 2nd | `getByLabel` | `getByLabel('Email')` | Form fields with labels |
| 3rd | `getByText` | `getByText('Welcome')` | Visible text content |
| 4th | `getByPlaceholder` | `getByPlaceholder('Search...')` | Inputs without labels |
| Last | `getByTestId` | `getByTestId('chat-list')` | Only when semantic selectors fail |

## Assertion Patterns
```typescript
// ✅ Prefer — auto-waits for condition
await expect(page.getByText('Success')).toBeVisible()
await expect(page).toHaveURL(/\/dashboard/)
await expect(page.getByRole('list')).toContainText('Item')

// ✅ For dynamic content — explicit timeout
await expect(page.getByText('New message')).toBeVisible({ timeout: 10000 })

// ❌ NEVER use hard-coded waits
await page.waitForTimeout(2000)  // BAD — flaky and slow
```

## Test Data Rules
- **Unique identifiers**: Always `test-${Date.now()}-<random>@example.com`
- **Independent tests**: Each test creates its own data — never depend on other tests' state
- **No hardcoded emails**: Never use `test@example.com` — will collide between test runs
- **Screenshots**: Captured automatically on failure in CI; add manually for debugging

## Checklist
- [ ] Test file created/updated in `apps/web/e2e/`
- [ ] Descriptive test names (reads like a sentence)
- [ ] Uses `getByRole` / `getByLabel` selectors (not CSS selectors)
- [ ] Authentication handled with unique user per test run
- [ ] No `waitForTimeout` — uses proper assertions
- [ ] Page objects created for complex pages
- [ ] Passes locally: `pnpm test:e2e --grep "test name"`
- [ ] Handles real-time Convex updates appropriately
