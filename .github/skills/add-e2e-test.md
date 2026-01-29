# Skill: Add E2E Test

## When to Use
Adding Playwright end-to-end tests for a feature.

## Steps

### 1. Identify Test Scope
Answer these questions:
- What user flow are we testing?
- What are the success criteria?
- What edge cases should be covered?

### 2. Create/Update Spec File
Add to `e2e/feature.spec.ts`:
```typescript
import { test, expect } from '@playwright/test'

test.describe('Feature Name', () => {
  test('should do expected behavior', async ({ page }) => {
    // Arrange - Set up the test state
    await page.goto('/route')
    
    // Act - Perform the user action
    await page.getByRole('button', { name: 'Action' }).click()
    
    // Assert - Verify the expected outcome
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
```typescript
test.describe('Authenticated Feature', () => {
  test.beforeEach(async ({ page }) => {
    // Login via UI
    await page.goto('/auth/login')
    await page.fill('[name="email"]', `test-${Date.now()}@example.com`)
    await page.fill('[name="password"]', 'testpassword123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/dashboard')
  })
  
  test('authenticated user can access feature', async ({ page }) => {
    await page.goto('/protected-route')
    await expect(page.getByText('Protected Content')).toBeVisible()
  })
})
```

### 4. Add Page Object (for complex pages)
Create `e2e/pages/feature.page.ts`:
```typescript
import { Page, Locator } from '@playwright/test'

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

### 5. Run Locally
```bash
# Run all E2E tests
pnpm test:e2e

# Run specific test file
pnpm test:e2e --grep "Feature Name"

# Run in headed mode (see browser)
pnpm test:e2e --headed

# Run with debug mode
pnpm test:e2e --debug
```

### 6. Verify in CI
Push and check GitHub Actions run passes.

## Best Practices

### Selectors (prefer in this order)
1. `getByRole` - Most accessible and resilient
2. `getByText` - For visible text
3. `getByLabel` - For form fields
4. `getByTestId` - Only when semantic selectors fail

### Assertions
- Use `toBeVisible()` over `toHaveCount()`
- Use `waitFor` for async state changes
- Avoid hard-coded waits (`page.waitForTimeout`)

### Test Data
- Use unique identifiers: `test-${Date.now()}@example.com`
- Don't rely on seed data—tests should be independent
- Clean up created data in `afterEach` when possible

### Screenshots
Screenshots are captured automatically on failure in CI.
For debugging, add manual screenshots:
```typescript
await page.screenshot({ path: 'debug.png' })
```

## Checklist
- [ ] Test file created/updated
- [ ] Descriptive test names (reads like a sentence)
- [ ] Auth handled if needed
- [ ] Page objects created for complex pages
- [ ] Passes locally: `pnpm test:e2e --grep "test name"`
- [ ] Passes in CI
