# E2E Tests AGENTS.md

## Context
This directory contains Playwright end-to-end tests for the chat application.

## Test Structure
- `auth.spec.ts` - Authentication flow tests (sign up, sign in, sign out)
- `chat.spec.ts` - Chat functionality tests (create chats, send messages)
- `fixtures/` - Test fixtures and helpers

## Test Patterns

### Page Object Pattern
Use page objects for reusable interactions:

```typescript
class AuthPage {
  constructor(private page: Page) {}
  
  async signIn(email: string, password: string) {
    await this.page.goto('/auth/login');
    await this.page.fill('[name="email"]', email);
    await this.page.fill('[name="password"]', password);
    await this.page.click('button[type="submit"]');
  }
}
```

### Test User Management
- Use unique email addresses for each test run to avoid conflicts
- Clean up test data after tests complete when possible
- Use the test fixtures from `convex/testing/fixtures.ts` as reference

## Running Tests

```bash
# Run all E2E tests
pnpm test:e2e

# Run specific test file
pnpm test:e2e auth.spec.ts

# Run in headed mode for debugging
pnpm test:e2e --headed

# Run with UI
pnpm test:e2e --ui
```

## Dependencies on Stack

### Convex Real-time
- Tests should account for real-time updates
- Use `page.waitForSelector` or `expect(locator).toBeVisible()` for dynamic content
- Messages and chat lists update automatically via subscriptions

### Better Auth
- Auth state is persisted in cookies
- Use `page.context().storageState()` to save auth state between tests
- Consider using test fixtures that pre-authenticate users
