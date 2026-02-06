# User Journeys

## Overview
This document defines the complete user journeys for the E2EE Chat Application built with TanStack Start + Convex. Each journey maps a real-world scenario from start to finish and forms the basis for E2E test coverage.

---

## UJ1: New User Onboarding

**Persona:** First-time visitor  
**Goal:** Create an account and start using the app

### Flow
```
Home Page → Click "Sign Up" → Fill registration form → Submit
→ Auto-redirect to /chat → See empty chat state → Explore UI
```

### Steps
1. User visits the landing page at `/`
2. Sees welcome text, feature list, "Sign In" and "Sign Up" buttons
3. Clicks "Sign Up" → navigated to `/auth/signup`
4. Sees "Create your account" heading and form with Name, Email, Password fields
5. Fills in valid details (name, unique email, password ≥ 8 chars)
6. Clicks "Sign Up" button
7. Loading state shown ("Creating account...")
8. Redirected to `/chat`
9. Sees the chat interface: UserHeader, ChatSidebar (empty), placeholder panel
10. User header shows their name and email

### Edge Cases
- Duplicate email → error message displayed
- Weak password (< 8 chars) → HTML5 validation
- Invalid email format → HTML5 validation
- Empty fields → HTML5 required validation
- Network error → "An unexpected error occurred"

---

## UJ2: Returning User Login

**Persona:** Existing user  
**Goal:** Sign into their account and access existing chats

### Flow
```
Home Page → Click "Sign In" → Fill credentials → Submit
→ Auto-redirect to /chat → See existing chats in sidebar
```

### Steps
1. User visits `/` or `/auth/login`
2. Sees "Sign in to your account" heading and form
3. Enters email and password
4. Clicks "Sign In" button
5. Loading state ("Signing in...")
6. Redirected to `/chat`
7. Sees existing chats in sidebar

### Edge Cases
- Wrong password → "Invalid email or password"
- Non-existent account → error message
- Deleted account → error message
- Empty fields → HTML5 validation

---

## UJ3: Chat Creation

**Persona:** Authenticated user  
**Goal:** Create new conversations

### Flow
```
Chat Page → Click "New Chat" → Select type → Fill details → Create
→ Chat appears in sidebar → Auto-selected
```

### Steps
1. User is on `/chat`
2. Clicks the "+" (New chat) button in sidebar
3. Create Chat dialog opens as a modal
4. Selects chat type (Group or Channel)
5. For Group: enters group name
6. For Channel: enters channel name + optional description
7. E2E encryption toggle visible (default: on)
8. Clicks "Create"
9. Dialog closes
10. New chat appears in sidebar
11. Chat is auto-selected

### Edge Cases
- Missing name for group/channel → validation error
- Cancel button → dialog closes, no chat created
- Click backdrop → dialog closes
- Very long name → accepted (no frontend limit)
- Special characters in name → accepted

---

## UJ4: Messaging

**Persona:** Authenticated user in a chat  
**Goal:** Send and receive messages

### Flow
```
Select chat → See messages (or empty state) → Type message → Send
→ Message appears in chat → Timestamp shown
```

### Steps
1. User selects a chat from sidebar
2. Chat view loads with header, messages area, input area
3. Empty state shown if no messages ("No messages yet")
4. User types in the message textarea
5. Send button activates (changes color) when text is entered
6. User clicks Send or presses Enter
7. Message appears in chat with bubble styling
8. Message shows timestamp
9. Own messages appear on the right (blue), others on the left (gray)

### Edge Cases
- Empty message → send button disabled, won't send
- Whitespace-only message → won't send (trimmed to empty)
- Very long message → accepted, text wraps
- Shift+Enter → newline (not send)
- Rapid sequential sends → all delivered in order
- Message while sending another → new message queued

---

## UJ5: Chat Sidebar Navigation

**Persona:** User with multiple chats  
**Goal:** Find and switch between conversations

### Flow
```
View sidebar → See chat list → Search → Filter → Select chat
→ Chat view updates → Unread count resets
```

### Steps
1. Sidebar shows all chats sorted by most recent message
2. Each chat item shows: avatar, name, last message preview, time, unread badge
3. User types in search box
4. Chat list filters by name match
5. User selects a chat
6. Selected chat highlighted
7. Chat view panel shows the selected conversation

### Edge Cases
- Search with no results → "No conversations" empty state
- Clear search → all chats reappear
- Direct message chat → shows "Direct Message" if no name

---

## UJ6: Settings Management

**Persona:** Authenticated user  
**Goal:** View and manage account settings

### Flow
```
Chat Page → Menu → Settings → Browse tabs → Modify settings → Save
```

### Steps
1. User clicks menu (three dots) in UserHeader
2. Dropdown shows Settings, Privacy & Security, Sign out
3. Clicks "Settings" → navigated to `/settings`
4. Settings page has sidebar with tabs: Profile, Security, Privacy, Account
5. Profile tab (default): shows avatar, name, email, edit name field, Save button
6. Security tab: shows E2EE status, change password form
7. Privacy tab: shows toggles (Read Receipts, Typing Indicators, Last Seen)
8. Account tab: shows email, "Account Created", Danger Zone with Delete button

### Edge Cases
- Back button → returns to `/chat`
- Unauthenticated access → redirected to `/auth/login`

---

## UJ7: Account Deletion

**Persona:** User wants to leave  
**Goal:** Permanently delete their account and all data

### Flow
```
Settings → Account tab → Delete Account → Confirm → Process
→ Redirect to /goodbye → Return to home
```

### Steps
1. User is on Settings > Account tab
2. Clicks "Delete Account" button
3. Confirmation panel appears with warning and list of data to be deleted
4. User can click "Cancel" to abort
5. User clicks "Yes, Delete My Account"
6. Loading state ("Deleting…")
7. Account deleted on backend (user, messages, keys, memberships)
8. Redirected to `/goodbye`
9. Sees "Account Deleted" confirmation page
10. Clicks "Return to Home" → goes to `/`

### Edge Cases
- Cancel deletion → confirmation hides, stays on settings
- Try to sign in with deleted account → error message
- Deleted user's messages → soft-deleted (shown as "Message deleted")

---

## UJ8: Session Persistence

**Persona:** Authenticated user  
**Goal:** Stay logged in across page loads

### Flow
```
Sign in → Refresh page → Still authenticated → Navigate → Still authenticated
→ Sign out → Redirected to login
```

### Steps
1. User signs in successfully
2. Refreshes the page → still on `/chat`, still authenticated
3. Navigates to `/` then back to `/chat` → still authenticated
4. Clicks Sign Out → redirected to `/auth/login`
5. Tries to access `/chat` → redirected to `/auth/login`

---

## UJ9: Sign Out

**Persona:** Authenticated user  
**Goal:** End their session

### Flow
```
Chat Page → Click Sign Out → Session cleared → Redirect to login
→ Protected routes inaccessible
```

### Steps
1. User clicks "Sign out" button (in UserHeader menu or dropdown)
2. Session is cleared
3. Redirected to `/auth/login`
4. Accessing `/chat` redirects to login
5. Accessing `/settings` redirects to login

---

## UJ10: Cross-Page Navigation

**Persona:** Any user  
**Goal:** Navigate between different sections of the app

### Flow
```
Home ↔ Auth ↔ Chat ↔ Settings ↔ Goodbye
```

### Navigation Map
| From | To | Method |
|------|----|--------|
| Home | Sign In | Click "Sign In" link |
| Home | Sign Up | Click "Sign Up" link |
| Home | Chat | Click "Go to Chat" (when authenticated) |
| Sign In | Sign Up | Click "create a new account" link |
| Sign Up | Sign In | Click "Sign in" link |
| Sign In | Chat | Auto-redirect on success |
| Sign Up | Chat | Auto-redirect on success |
| Chat | Settings | UserHeader menu → Settings |
| Settings | Chat | Back button / link |
| Settings | Goodbye | After account deletion |
| Goodbye | Home | "Return to Home" link |

---

## UJ11: Home Page Experience

**Persona:** Any visitor  
**Goal:** Understand the app and find their way

### Authenticated Flow
```
Visit / → See welcome + chat count → Click "Go to Chat"
```

### Unauthenticated Flow
```
Visit / → See welcome + tech stack → Click "Sign In" or "Sign Up"
```

### Steps
1. Page shows "TanStack + Convex Chat" heading
2. Shows feature list (TanStack Start, Convex, Better Auth, Tailwind)
3. If authenticated: shows chat count, "Go to Chat" button
4. If not authenticated: shows "Sign in to view your chats", Sign In/Up buttons
