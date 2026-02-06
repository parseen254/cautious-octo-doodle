# Skill: Add Convex Function

## When to Use
Adding a new query, mutation, or action to the Convex backend.

## Steps

### 1. Determine Function Type
| Type | Use When |
|------|----------|
| `authenticatedQuery` | Reading data for a logged-in user |
| `authenticatedMutation` | Writing data for a logged-in user |
| `query` / `mutation` | Public endpoints (rare — most should be authenticated) |
| `action` | External API calls, file processing, or non-deterministic work |
| `internalMutation` / `internalQuery` | Called only by other Convex functions, not exposed to clients |

### 2. Add Function to Domain File
Place in the appropriate domain file (`chats.ts`, `messages.ts`, `users.ts`, `keys.ts`).
Create a new file only if the function belongs to a new domain.

```typescript
// apps/web/convex/<domain>.ts
import { v } from "convex/values";
import { authenticatedMutation, authenticatedQuery } from "./middleware/auth";

/**
 * Brief description of what this query returns.
 * @returns Array of items belonging to the authenticated user
 */
export const list = authenticatedQuery({
  args: {},
  handler: async (ctx, _args, auth) => {
    return ctx.db
      .query("myTable")
      .withIndex("by_user", (q) => q.eq("userId", auth.userId))
      .collect();
  },
});

/**
 * Brief description of what this mutation does.
 * @param text - The text content to create
 * @returns The ID of the created record
 */
export const create = authenticatedMutation({
  args: { text: v.string() },
  handler: async (ctx, args, auth) => {
    return ctx.db.insert("myTable", {
      text: args.text,
      userId: auth.userId,
      createdAt: Date.now(),
    });
  },
});
```

### 3. Add Chat-Level Permissions (if applicable)
```typescript
import { requireChatMember, requireChatAdmin } from "./middleware/auth";

export const sendMessage = authenticatedMutation({
  args: {
    chatId: v.id("chats"),
    content: v.string(),
  },
  handler: async (ctx, args, auth) => {
    // Verify user is a member of this chat
    await requireChatMember(ctx, args.chatId);

    return ctx.db.insert("messages", {
      chatId: args.chatId,
      senderId: auth.userId,
      content: args.content,
      contentType: "text",
      createdAt: Date.now(),
    });
  },
});
```

### 4. Write Tests
Add tests in `apps/web/convex/<domain>.test.ts`:

```typescript
import { convexTest } from "convex-test";
import { expect, test, describe } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { TEST_USERS } from "./testing/fixtures";
import { seedUsers } from "./testing/seed";

const modules = import.meta.glob("./**/*.ts");

describe("myDomain", () => {
  test("authenticated user can list their items", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => seedUsers(ctx));

    const result = await t
      .withIdentity({ subject: TEST_USERS.alice.authId, name: "Alice" })
      .query(api.myDomain.list, {});

    expect(result).toEqual([]);
  });

  test("authenticated user can create an item", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => seedUsers(ctx));

    const id = await t
      .withIdentity({ subject: TEST_USERS.alice.authId, name: "Alice" })
      .mutation(api.myDomain.create, { text: "hello" });

    expect(id).toBeDefined();
  });

  test("unauthenticated user is rejected", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.query(api.myDomain.list, {})
    ).rejects.toThrowError("Unauthorized: You must be logged in");
  });
});
```

### 5. Use in Frontend
```typescript
import { useQuery, useMutation } from "convex/react";
import { api } from "~/convex/_generated/api";

function MyComponent() {
  const items = useQuery(api.myDomain.list, {});
  const createItem = useMutation(api.myDomain.create);

  const handleCreate = async () => {
    await createItem({ text: "New item" });
    // No need to refetch — Convex updates reactively
  };

  return (/* ... */);
}
```

### 6. Validate
```bash
pnpm convex:dev     # Ensure schema/functions compile
pnpm test:once      # Run all unit tests
pnpm typecheck      # Verify TypeScript types
```

## Arg Validators Reference
| Validator | Example |
|-----------|---------|
| `v.string()` | Text fields |
| `v.number()` | Timestamps, counts |
| `v.boolean()` | Flags |
| `v.id("tableName")` | Foreign key references |
| `v.optional(v.string())` | Optional fields |
| `v.union(v.literal("a"), v.literal("b"))` | Enums |
| `v.array(v.string())` | Arrays |
| `v.object({ key: v.string() })` | Nested objects |

## Checklist
- [ ] Function added to correct domain file
- [ ] Uses `authenticatedQuery`/`authenticatedMutation` (not bare `query`/`mutation`)
- [ ] Args validated with `v.object()` validators
- [ ] Chat-level permissions added if touching chat data
- [ ] JSDoc comment on exported function
- [ ] Tests: success path + unauthorized path
- [ ] `pnpm test:once` passes
- [ ] `pnpm typecheck` passes
