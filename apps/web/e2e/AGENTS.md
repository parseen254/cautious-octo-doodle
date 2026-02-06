# E2E Testing Guidelines (Playwright)

## Context7 Library
- `/microsoft/playwright` for API docs and test patterns

## Prerequisites
The full stack must be running before executing E2E tests:
```bash
pnpm dev          # Starts Docker (Convex + PostgreSQL) + app
# or
pnpm dev:app      # App only (if Docker is already running)
```

## Test Structure
| File | Scope |
|------|-------|
| `auth.spec.ts` | Authentication flows (sign up, sign in, sign out) |
| `chat.spec.ts` | Chat functionality (create chats, send messages, real-time updates) |

Follow `.github/skills/add-e2e-test.md` when creating new test files.

## Configuration
- Playwright config: `apps/web/playwright.config.ts`
- Base URL defaults to `http://localhost:3000`
- Tests run against the full stack (Convex backend + TanStack Start app)

## Test Patterns

### Authentication Helper
Most tests need an authenticated user. Sign up with unique emails per test run:

```typescript
async function signUp(page: Page, name: string) {
  const email = `test-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  await page.goto('/auth/signup');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('TestPassword123!');
  await page.getByRole('button', { name: 'Sign Up' }).click();
  return email;
}
```

### Selector Priority (most → least preferred)
1. `getByRole('button', { name: 'Submit' })` — accessible and resilient
2. `getByText('Expected text')` — for visible content
3. `getByLabel('Email')` — for form fields
4. `getByTestId('custom-id')` — only when semantic selectors fail

### Assertions
```typescript
// ✅ Good — waits for element
await expect(page.getByText('Chat created')).toBeVisible();

// ✅ Good — waits for navigation
await expect(page).toHaveURL(/\/chat/);

// ❌ Bad — never use hard-coded waits
await page.waitForTimeout(2000);
```

### Handling Real-time Updates
Convex provides real-time subscriptions. Chat messages and lists update automatically:
```typescript
// Wait for real-time data to appear
await expect(page.getByText('Hello from Alice')).toBeVisible({ timeout: 10000 });
```

### Page Object Pattern (for complex pages)
```typescript
export class ChatPage {
  constructor(private page: Page) {}

  readonly messageInput = this.page.getByPlaceholder('Type a message');
  readonly sendButton = this.page.getByRole('button', { name: 'Send' });

  async goto(chatId: string) {
    await this.page.goto(`/chat/${chatId}`);
  }

  async sendMessage(text: string) {
    await this.messageInput.fill(text);
    await this.sendButton.click();
  }
}
```

## Running Tests

```bash
pnpm test:e2e                           # Run all E2E tests
pnpm test:e2e --grep "sign up"          # Run tests matching pattern
pnpm test:e2e --headed                  # See browser during tests
pnpm test:e2e --debug                   # Step-through debugger
pnpm test:e2e --ui                      # Interactive UI mode
```

## Best Practices
- **Unique test data**: Use `Date.now()` + random suffix for emails to avoid conflicts
- **Independent tests**: Each test should set up its own state — don't rely on other tests
- **No `waitForTimeout`**: Always wait for specific conditions (`toBeVisible`, `toHaveURL`, etc.)
- **Screenshots**: Captured automatically on failure in CI; add manual ones for debugging
- **Auth state**: Use `page.context().storageState()` to share auth between tests in a describe block

## Sub-Agent Notes
- Auth flows are foundational — `auth.spec.ts` changes can break `chat.spec.ts`
- E2E tests are safe to modify in parallel as long as they use unique test data
- Always run the full suite locally before committing: `pnpm test:e2e`

