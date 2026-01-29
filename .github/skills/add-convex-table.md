# Skill: Add Convex Table

## When to Use
Adding a new database table to the Convex schema.

## Steps

### 1. Update Schema
Edit `apps/web/convex/schema.ts`:
```typescript
myNewTable: defineTable({
  field1: v.string(),
  field2: v.optional(v.number()),
  createdAt: v.number(),
})
  .index("by_field1", ["field1"])
```

### 2. Add Test Fixtures
Edit `apps/web/convex/testing/fixtures.ts`:
```typescript
export const TEST_MY_NEW_TABLE = {
  example1: { field1: "value", createdAt: Date.now() },
};
```

### 3. Update Seed Function
Edit `apps/web/convex/testing/seed.ts` if table should be seeded:
```typescript
export async function seedMyNewTable(ctx: GenericCtx) {
  const id = await ctx.db.insert("myNewTable", TEST_MY_NEW_TABLE.example1);
  return { id };
}
```

### 4. Run Validation
```bash
pnpm convex:dev
```
Ensure no schema errors appear.

### 5. Create Basic Tests
Add `apps/web/convex/myNewTable.test.ts`:
```typescript
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

test("can insert into myNewTable", async () => {
  const t = convexTest(schema, modules);
  const id = await t.run(async (ctx) => {
    return ctx.db.insert("myNewTable", {
      field1: "test",
      createdAt: Date.now(),
    });
  });
  expect(id).toBeDefined();
});
```

### 6. Document
Add JSDoc comments to table definition if purpose isn't obvious:
```typescript
/**
 * Stores user preferences for notification settings.
 * @index by_field1 - Used for looking up by field1
 */
myNewTable: defineTable({...})
```

## Checklist
- [ ] Table defined in schema.ts
- [ ] Indexes added for common query patterns
- [ ] Fixtures added for testing
- [ ] Seed function updated (if applicable)
- [ ] Basic tests written
- [ ] `pnpm convex:dev` passes
- [ ] `pnpm test:once` passes
