# Skill: Add Frontend Component

## When to Use
Creating a new React component for the TanStack Start frontend.

## Steps

### 1. Choose the Right Directory
| Directory | For |
|-----------|-----|
| `src/components/auth/` | Authentication UI (sign in, sign up, session) |
| `src/components/chat/` | Chat features (messages, sidebar, input) |
| `src/components/common/` | Shared/reusable UI (headers, buttons, modals) |

### 2. Create Component File
`apps/web/src/components/<domain>/MyComponent.tsx`:

```typescript
import { cn } from "~/lib/utils";

type MyComponentProps = {
  title: string;
  className?: string;
  children?: React.ReactNode;
};

export function MyComponent({ title, className, children }: MyComponentProps) {
  return (
    <div className={cn("p-4 rounded-lg border", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}
```

### 3. Add Convex Data (if needed)
```typescript
import { useQuery, useMutation } from "convex/react";
import { api } from "~/convex/_generated/api";

export function ChatList() {
  // Real-time query — auto-updates when data changes
  const chats = useQuery(api.chats.list, {});

  if (chats === undefined) {
    return <div className="animate-pulse">Loading...</div>;
  }

  return (
    <ul>
      {chats.map((chat) => (
        <li key={chat._id}>{chat.name ?? "Direct Message"}</li>
      ))}
    </ul>
  );
}
```

### 4. Add Mutations
```typescript
import { useMutation } from "convex/react";
import { api } from "~/convex/_generated/api";
import { useState } from "react";

export function CreateChatForm() {
  const [name, setName] = useState("");
  const createChat = useMutation(api.chats.create);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createChat({ name, type: "group" });
    setName(""); // Reset form — Convex auto-updates the list
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Chat name"
        className="border rounded px-3 py-2"
      />
      <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
        Create
      </button>
    </form>
  );
}
```

### 5. Add Auth-Dependent UI (if needed)
```typescript
import { useSession } from "~/lib/auth-client";

export function UserGreeting() {
  const { data: session, isPending } = useSession();

  if (isPending) return <div>Loading...</div>;
  if (!session) return <div>Please sign in</div>;

  return <div>Hello, {session.user.name}!</div>;
}
```

### 6. Export from Barrel File
Add to `src/components/<domain>/index.ts`:
```typescript
export { MyComponent } from "./MyComponent";
```

### 7. Use in Route
```typescript
import { MyComponent } from "~/components/<domain>";

function RouteComponent() {
  return <MyComponent title="Hello" />;
}
```

### 8. Write Tests (for complex components)
`apps/web/src/components/<domain>/MyComponent.test.tsx`:
```typescript
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { MyComponent } from "./MyComponent";

test("renders title", () => {
  render(<MyComponent title="Test Title" />);
  expect(screen.getByText("Test Title")).toBeDefined();
});
```

## Styling Patterns

### Class Merging
```typescript
import { cn } from "~/lib/utils";

// Allows consumers to override/extend styles
<div className={cn("base-styles", isActive && "active-styles", className)} />
```

### Common Tailwind Patterns
```typescript
// Card
"rounded-lg border bg-white p-4 shadow-sm"

// Button
"inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"

// Input
"w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"

// Loading skeleton
"animate-pulse rounded bg-gray-200 h-4 w-full"
```

## Key Rules
- Use `type` for props, never `interface`
- Always accept optional `className` prop for composability
- Handle loading states: `useQuery` returns `undefined` while loading
- Handle empty states: show helpful UI when data is empty
- No inline styles — always use Tailwind classes
- No additional state libraries — `useState`/`useReducer` + Convex is sufficient

## Checklist
- [ ] Component created in correct domain directory
- [ ] Uses `type` for props (not `interface`)
- [ ] Accepts optional `className` prop
- [ ] Handles loading state (if uses `useQuery`)
- [ ] Handles empty state
- [ ] Exported from domain barrel file (`index.ts`)
- [ ] Used in at least one route
- [ ] Test written (for components with logic)
- [ ] Looks correct in the browser: `pnpm dev:app`
