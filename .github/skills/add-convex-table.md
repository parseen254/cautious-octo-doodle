# Skill: Add Convex Table

## When to Use
Adding a new database table to the Convex schema.

## Steps

### 1. Update Schema
Edit `apps/web/convex/schema.ts`. Add the table definition alongside existing tables:

```typescript
/**
 * Brief description of the table purpose.
 * @index by_field1 — Used for querying by field1
 */
myNewTable: defineTable({
  /** Description of field */
  field1: v.string(),
  /** Optional description */
  field2: v.optional(v.number()),
  /** Foreign key to users table */
  userId: v.id("users"),
  /** Creation timestamp (Date.now()) */
  createdAt: v.number(),
})
  .index("by_field1", ["field1"])
  .index("by_user", ["userId"]),
```

### Index Design Guidelines
- Add indexes for fields used in `.withIndex()` queries
- Compound indexes: put equality fields first, range fields last
- Name convention: `by_<fieldName>` or `by_<field1>_<field2>` for compound

### 2. Add Test Fixtures
Edit `apps/web/convex/testing/fixtures.ts`:

```typescript
export const TEST_MY_NEW_TABLE = {
  example1: {
    field1: "test-value",
    createdAt: 1704067200000, // Use fixed timestamps, not Date.now()
  },
} as const;  // Always use `as const`
```

### 3. Update Seed Function
Edit `apps/web/convex/testing/seed.ts` if table should be seeded in tests:

```typescript
import { TEST_MY_NEW_TABLE } from "./fixtures";

export async function seedMyNewTable(
  ctx: SeedContext,
  userId: Id<"users">
) {
  const id = await ctx.db.insert("myNewTable", {
    ...TEST_MY_NEW_TABLE.example1,
    userId,
    createdAt: Date.now(),
  });
  return { id };
}
```

### 4. Run Validation
```bash
pnpm convex:dev       # Validates schema compiles correctly
pnpm typecheck        # Ensures generated types are correct
```

### 5. Create Domain Functions
Add `apps/web/convex/myNewTable.ts` with basic CRUD operations using
`authenticatedQuery` / `authenticatedMutation`. Follow `.github/skills/add-convex-function.md`.

### 6. Create Tests
Add `apps/web/convex/myNewTable.test.ts`:

```typescript
import { convexTest } from "convex-test";
import { expect, test, describe } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { TEST_USERS } from "./testing/fixtures";
import { seedUsers } from "./testing/seed";

const modules = import.meta.glob("./**/*.ts");

describe("myNewTable", () => {
  test("can insert into myNewTable", async () => {
    const t = convexTest(schema, modules);
    const { aliceId } = await t.run(async (ctx) => seedUsers(ctx));

    const id = await t.run(async (ctx) => {
      return ctx.db.insert("myNewTable", {
        field1: "test",
        userId: aliceId,
        createdAt: Date.now(),
      });
    });

    expect(id).toBeDefined();
  });

  test("unauthenticated access is rejected", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.query(api.myNewTable.list, {})
    ).rejects.toThrowError("Unauthorized: You must be logged in");
  });
});
```

### 7. Document
If the table purpose isn't obvious from the name, add a multi-line JSDoc comment
above the `defineTable()` call in `schema.ts`.

## Checklist
- [ ] Table defined in `schema.ts` with JSDoc comments
- [ ] Indexes added for common query patterns
- [ ] Fixtures added in `testing/fixtures.ts` (with `as const`)
- [ ] Seed function added in `testing/seed.ts` (if applicable)
- [ ] Domain function file created with authenticated queries/mutations
- [ ] Tests written (success + failure paths)
- [ ] `pnpm convex:dev` passes (schema compiles)
- [ ] `pnpm test:once` passes
- [ ] `pnpm typecheck` passes

