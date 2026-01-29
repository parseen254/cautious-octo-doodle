# Convex Backend Guidelines

## Context7 Libraries
- `/convex/convex` for API docs
- `/convex-dev/better-auth` for auth patterns

## Schema Changes
- Update `testing/fixtures.ts` when adding tables
- Run `pnpm convex:dev` to validate before commit
- Document index choices in comments
- Follow `skills/add-convex-table.md` for new tables

## Auth Guard Pattern
Use `authenticatedMutation`/`authenticatedQuery` wrappers from `middleware/auth.ts`.

```typescript
// Standard pattern for authenticated mutations
export const myMutation = authenticatedMutation({
  args: { text: v.string() },
  handler: async (ctx, args, { user }) => {
    // user is guaranteed to exist here
    return ctx.db.insert("items", { 
      text: args.text, 
      userId: user.subject 
    });
  },
});
```

## Function Organization
- One file per domain: `chats.ts`, `messages.ts`, `users.ts`
- Internal functions prefixed with `internal`
- HTTP actions in `http.ts`

## Testing
- Initialize: `convexTest(schema, modules)`
- Seed: `await t.run(seedTestData)`
- Assert errors: `.rejects.toThrowError("message")`
- Always test both success and failure paths

## Validation
- Use `v.object()` for all args
- Add custom validators in `lib/validators.ts`
- Return meaningful error messages

## Sub-Agent Notes
- Schema files are shared—coordinate changes carefully
- If you see `// WIP` comments, do not modify that code
- Check `testing/fixtures.ts` before adding test data
