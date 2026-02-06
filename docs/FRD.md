# Functional Requirements Document (FRD)

## E2EE Chat Application — TanStack Start + Convex

**Version:** 1.0  
**Date:** 2026-02-06  
**Status:** Active  

---

## 1. Introduction

### 1.1 Purpose
This document defines the functional requirements for the E2EE Chat Application, a real-time encrypted messaging platform built with TanStack Start (SSR), Convex (self-hosted with PostgreSQL), and Better Auth. It serves as the source of truth for feature behavior, screen definitions, and E2E test acceptance criteria.

### 1.2 Scope
The application provides:
- Email/password authentication with session management
- Real-time chat (direct messages, groups, channels)
- End-to-end encryption (Signal-style: X3DH + Double Ratchet)
- User profile and settings management
- Account lifecycle (sign up → use → delete)

### 1.3 Tech Stack
| Layer | Technology |
|-------|------------|
| Frontend | TanStack Start v1.120+, React 19 |
| Backend | Convex (self-hosted), PostgreSQL 16 |
| Auth | Better Auth v1.4.9 |
| E2EE | libsodium-wrappers (X3DH + Double Ratchet) |
| Styling | Tailwind CSS v3 |
| Testing | Playwright (E2E), Vitest (unit) |

---

## 2. Screens & Features

### 2.1 Home Page (`/`)

**Screen Description:**  
Landing page showing app branding, feature overview, and auth-state-aware navigation.

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| HP-01 | Display app title | P0 | "TanStack + Convex Chat" heading visible |
| HP-02 | Show feature list | P1 | Lists: TanStack Start, Convex, Better Auth, Tailwind CSS |
| HP-03 | Show auth-aware CTA (unauthenticated) | P0 | "Sign In" and "Sign Up" buttons visible when not logged in |
| HP-04 | Show auth-aware CTA (authenticated) | P0 | "Go to Chat" button visible when logged in |
| HP-05 | Display chat count when authenticated | P1 | Shows "You have N chat(s)" text |
| HP-06 | Show loading state for session | P1 | "Loading session..." text during auth check |
| HP-07 | Navigation links work | P0 | Sign In → /auth/login, Sign Up → /auth/signup, Go to Chat → /chat |

---

### 2.2 Sign Up Page (`/auth/signup`)

**Screen Description:**  
Registration form for new users with name, email, and password fields.

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| SU-01 | Display registration heading | P0 | "Create your account" heading visible |
| SU-02 | Show Name field | P0 | Input with label "Name", required |
| SU-03 | Show Email field | P0 | Input with label "Email", type=email, required |
| SU-04 | Show Password field | P0 | Input with label "Password", type=password, required, minLength=8 |
| SU-05 | Show Sign Up button | P0 | Button with text "Sign Up" |
| SU-06 | Link to Sign In page | P0 | "Sign in" link navigates to /auth/login |
| SU-07 | Successful registration redirects | P0 | Redirects to /chat after successful signup |
| SU-08 | Show loading state | P1 | Button shows "Creating account..." while submitting |
| SU-09 | Show error for duplicate email | P0 | Error message displayed for existing email |
| SU-10 | HTML5 validation for email format | P1 | Invalid email prevented by browser |
| SU-11 | HTML5 validation for required fields | P1 | Empty fields prevented by browser |
| SU-12 | Show error for server failures | P1 | "An unexpected error occurred" for network errors |

---

### 2.3 Sign In Page (`/auth/login`)

**Screen Description:**  
Login form for returning users with email and password.

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| SI-01 | Display login heading | P0 | "Sign in to your account" heading visible |
| SI-02 | Show Email field | P0 | Input with label "Email", type=email, required |
| SI-03 | Show Password field | P0 | Input with label "Password", type=password, required |
| SI-04 | Show Sign In button | P0 | Button with text "Sign In" |
| SI-05 | Link to Sign Up page | P0 | "create a new account" link navigates to /auth/signup |
| SI-06 | Successful login redirects | P0 | Redirects to /chat after successful signin |
| SI-07 | Show loading state | P1 | Button shows "Signing in..." while submitting |
| SI-08 | Show error for invalid credentials | P0 | Error message for wrong email/password |
| SI-09 | Show error for deleted account | P0 | Error message when trying to sign in after deletion |

---

### 2.4 Chat Page (`/chat`)

**Screen Description:**  
Main chat interface with three-panel layout: UserHeader (top), ChatSidebar (left), ChatView (right).

#### 2.4.1 User Header

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| UH-01 | Display user avatar | P0 | Avatar with first letter of name |
| UH-02 | Display user name | P0 | User's display name visible |
| UH-03 | Display user email | P1 | Email shown below name |
| UH-04 | Show encryption badge | P1 | "Secure" badge with lock icon visible |
| UH-05 | Show menu button | P0 | Three-dot menu button visible |
| UH-06 | Menu shows Settings link | P0 | Dropdown contains "Settings" option |
| UH-07 | Menu shows Privacy & Security link | P1 | Dropdown contains "Privacy & Security" option |
| UH-08 | Menu shows Sign Out | P0 | Dropdown contains "Sign out" button |
| UH-09 | Sign out clears session | P0 | Clicking Sign out redirects to /auth/login |
| UH-10 | Menu opens/closes on click | P0 | Toggle behavior on menu button click |
| UH-11 | Menu closes on backdrop click | P1 | Clicking outside menu closes it |
| UH-12 | Show loading skeleton | P1 | Pulse animation while session loading |

#### 2.4.2 Chat Sidebar

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| CS-01 | Display "Chats" heading | P0 | Heading visible in sidebar |
| CS-02 | Show new chat button | P0 | "+" button with "New chat" aria-label |
| CS-03 | Show search input | P1 | Search input with "Search conversations..." placeholder |
| CS-04 | List all user's chats | P0 | All chats listed sorted by last message time |
| CS-05 | Show chat avatar | P0 | Group=green, Channel=purple with #, Direct=blue |
| CS-06 | Show chat name | P0 | Chat name in list item |
| CS-07 | Show last message preview | P1 | Truncated to 40 chars with "..." |
| CS-08 | Show last message time | P1 | Time formatted (today=HH:MM, yesterday, weekday, date) |
| CS-09 | Show unread count badge | P1 | Blue badge with count, "9+" for >9 |
| CS-10 | Highlight selected chat | P0 | Selected chat has "active" class |
| CS-11 | Search filters chats | P1 | Typing in search filters by name match |
| CS-12 | Show empty state for no chats | P0 | "No conversations yet" with "Start a new chat" link |
| CS-13 | Show empty state for no search results | P1 | Empty state when search finds nothing |
| CS-14 | Show loading skeleton | P1 | Pulse animation while loading |
| CS-15 | "Start a new chat" opens dialog | P0 | Clicking empty state link opens create dialog |

#### 2.4.3 Create Chat Dialog

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| CD-01 | Modal dialog overlay | P0 | Full-screen overlay with centered dialog |
| CD-02 | "Create New Chat" heading | P0 | Dialog title visible |
| CD-03 | Chat type selector | P0 | Group and Channel buttons |
| CD-04 | Group type shows group name input | P0 | Label: "Group Name", required |
| CD-05 | Channel type shows channel name input | P0 | Label: "Channel Name", required |
| CD-06 | Channel type shows description | P1 | Optional textarea: "Description" |
| CD-07 | E2E encryption toggle | P1 | Toggle switch, default on |
| CD-08 | Create button | P0 | "Create" button submits form |
| CD-09 | Cancel button | P0 | "Cancel" closes dialog |
| CD-10 | Close button (X) | P0 | X button in header closes dialog |
| CD-11 | Backdrop click closes dialog | P1 | Clicking overlay closes without creating |
| CD-12 | Error displayed on failure | P1 | Error message shown in dialog |
| CD-13 | Loading state on create | P1 | "Creating..." shown while processing |
| CD-14 | Form resets on close | P1 | All fields cleared when dialog reopens |
| CD-15 | Created chat appears in sidebar | P0 | New chat visible in sidebar after creation |
| CD-16 | Created chat auto-selected | P0 | New chat is selected after creation |
| CD-17 | Name required validation | P0 | Error shown if name empty for group/channel |

#### 2.4.4 Chat View (Main Panel)

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| CV-01 | No chat selected placeholder | P0 | "No chat selected" with "Select a conversation..." |
| CV-02 | Chat header with name | P0 | Chat name in header when selected |
| CV-03 | Chat header with avatar | P0 | Avatar matching chat type |
| CV-04 | Member count display | P1 | "N members" shown in header |
| CV-05 | Encryption badge | P1 | Lock icon + "Encrypted" for encrypted chats |
| CV-06 | More options button | P1 | Three-dot button in chat header |
| CV-07 | Messages displayed | P0 | Messages shown in chronological order |
| CV-08 | Own messages aligned right (blue) | P0 | Sender's messages on right with outgoing style |
| CV-09 | Other messages aligned left (gray) | P0 | Received messages on left with incoming style |
| CV-10 | Sender name on received messages | P1 | Name above first message in group |
| CV-11 | Sender avatar on received messages | P1 | Avatar on first message in group |
| CV-12 | Message timestamps | P1 | HH:MM format on last message in group |
| CV-13 | Edited indicator | P1 | "edited" shown for edited messages |
| CV-14 | Deleted message placeholder | P1 | "Message deleted" italic for soft-deleted |
| CV-15 | Read receipt indicator | P1 | Checkmark on own messages |
| CV-16 | Auto-scroll to newest | P0 | Scrolls to bottom on new messages |
| CV-17 | Empty chat state | P0 | "No messages yet" + "Start the conversation!" |
| CV-18 | Loading skeleton | P1 | Pulse animation while loading |

#### 2.4.5 Message Input

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| MI-01 | Message textarea | P0 | Placeholder "Type a message..." |
| MI-02 | Send button | P0 | Send arrow button |
| MI-03 | Send button disabled when empty | P0 | Muted state when no text |
| MI-04 | Send button active when text present | P0 | Blue colored when text entered |
| MI-05 | Enter key sends message | P0 | Enter (without Shift) submits |
| MI-06 | Shift+Enter adds newline | P1 | Shift+Enter does not submit |
| MI-07 | Attachment button | P1 | Paperclip icon button |
| MI-08 | Emoji button | P1 | Smiley icon button inside input |
| MI-09 | Clear input after send | P0 | Input cleared after successful send |
| MI-10 | Disable during send | P1 | Input disabled while sending |
| MI-11 | Loading spinner on send | P1 | Spinner shown on send button |
| MI-12 | Trim whitespace | P0 | Whitespace-only messages not sent |

---

### 2.5 Settings Page (`/settings`)

**Screen Description:**  
Settings page with tabbed navigation: Profile, Security, Privacy, Account.

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| SP-01 | Display Settings heading | P0 | "Settings" heading in header |
| SP-02 | Back button to chat | P0 | Left arrow navigates to /chat |
| SP-03 | Protected route | P0 | Redirects to /auth/login if unauthenticated |
| SP-04 | Tab navigation | P0 | 4 tabs: Profile, Security, Privacy, Account |
| SP-05 | Default to Profile tab | P0 | Profile content shown on load |
| SP-06 | Tab switching | P0 | Click tab → shows corresponding content |
| SP-07 | Active tab highlighted | P0 | Blue color on active tab |

#### 2.5.1 Profile Tab

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| PT-01 | Display user avatar | P0 | Avatar with initial letter |
| PT-02 | Display user name | P0 | Name shown |
| PT-03 | Display user email | P0 | Email shown |
| PT-04 | Display Name input | P0 | Editable name field with current value |
| PT-05 | Save Changes button | P0 | Button to save profile updates |

#### 2.5.2 Security Tab

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| ST-01 | E2EE status indicator | P0 | Green "End-to-End Encryption Active" badge |
| ST-02 | Change Password section | P1 | Current, New, Confirm password fields |
| ST-03 | Update Password button | P1 | Button to submit password change |

#### 2.5.3 Privacy Tab

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| PV-01 | Read Receipts toggle | P1 | Toggle switch with description |
| PV-02 | Typing Indicators toggle | P1 | Toggle switch with description |
| PV-03 | Last Seen toggle | P1 | Toggle switch with description |

#### 2.5.4 Account Tab

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| AT-01 | Account email display | P0 | Email shown in account info |
| AT-02 | Account created date | P1 | Date shown (or "-") |
| AT-03 | Danger Zone section | P0 | Red bordered section |
| AT-04 | Delete Account button | P0 | Red "Delete Account" button |
| AT-05 | Deletion confirmation | P0 | "Are you sure?" with data deletion list |
| AT-06 | Cancel deletion | P0 | "Cancel" button hides confirmation |
| AT-07 | Confirm deletion | P0 | "Yes, Delete My Account" button |
| AT-08 | Loading state during deletion | P1 | "Deleting..." shown while processing |
| AT-09 | Error display on failure | P1 | Error message shown if deletion fails |
| AT-10 | Redirect after deletion | P0 | Redirects to /goodbye |

---

### 2.6 Goodbye Page (`/goodbye`)

**Screen Description:**  
Confirmation page shown after account deletion.

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| GP-01 | Success icon | P0 | Checkmark icon displayed |
| GP-02 | "Account Deleted" heading | P0 | Heading visible |
| GP-03 | Confirmation message | P0 | "permanently deleted" text |
| GP-04 | Farewell text | P1 | "Thank you" and "create a new account" text |
| GP-05 | Return to Home link | P0 | "Return to Home" button navigates to / |

---

## 3. Non-Functional Requirements

### 3.1 Authentication & Authorization
| ID | Requirement |
|----|-------------|
| NF-01 | Session persists across page refreshes |
| NF-02 | Sessions expire after 7 days of inactivity |
| NF-03 | Protected routes redirect to /auth/login |
| NF-04 | Auth token set on SSR for server-side queries |

### 3.2 Performance
| ID | Requirement |
|----|-------------|
| NF-05 | Chat list loads within 3 seconds |
| NF-06 | Messages appear in real-time (<500ms) |
| NF-07 | Page transitions feel instant |

### 3.3 Accessibility
| ID | Requirement |
|----|-------------|
| NF-08 | All interactive elements have aria labels |
| NF-09 | Dialog uses role="dialog" and aria-modal |
| NF-10 | Form inputs have associated labels |
| NF-11 | Error messages are visible and descriptive |
| NF-12 | Keyboard navigation works for all interactive elements |

### 3.4 Security
| ID | Requirement |
|----|-------------|
| NF-13 | Passwords never logged or exposed in client |
| NF-14 | Auth tokens stored in HTTP-only cookies |
| NF-15 | Chat membership validated before message access |
| NF-16 | Only admins can manage group/channel members |
| NF-17 | Only message senders can edit their messages |

---

## 4. Data Model Summary

### 4.1 Tables
| Table | Key Fields | Purpose |
|-------|-----------|---------|
| users | authId, name, email, keysInitialized | User profiles |
| chats | type, name, ownerId, lastMessageAt | Chat rooms |
| messages | chatId, senderId, content, contentType, deleted | Messages |
| chat_members | chatId, userId, role, lastReadAt | Membership |
| identity_keys | userId, deviceId, publicKey | E2EE identity |
| prekeys | userId, keyId, publicKey, used | One-time pre-keys |
| signed_prekeys | userId, keyId, publicKey, signature | Signed pre-keys |
| sessions | localUserId, remoteUserId, encryptedState | E2EE sessions |

### 4.2 Business Rules
- Direct chats require exactly one other member
- Group and channel chats require a name
- Duplicate direct chats are prevented
- Only admins can post in channels
- Only admins can add/remove members in groups/channels
- Users can remove themselves from chats
- Message edit is restricted to sender and text messages only
- Message delete is allowed for sender and chat admin

---

## 5. API Functions (Backend)

### 5.1 Users
| Function | Type | Auth | Description |
|----------|------|------|-------------|
| users.me | query | Yes | Get current user profile |
| users.get | query | No | Get public user info by ID |
| users.search | query | Yes | Search users by name/email |
| users.updateProfile | mutation | Yes | Update name/image |
| users.upsertFromAuth | mutation | No | Create/update user from auth |

### 5.2 Chats
| Function | Type | Auth | Description |
|----------|------|------|-------------|
| chats.list | query | Yes | List user's chats with unread counts |
| chats.get | query | Yes | Get chat details + members |
| chats.create | mutation | Yes | Create new chat |
| chats.addMember | mutation | Yes | Add member (admin for group/channel) |
| chats.removeMember | mutation | Yes | Remove member (self or admin) |
| chats.markAsRead | mutation | Yes | Update lastReadAt |

### 5.3 Messages
| Function | Type | Auth | Description |
|----------|------|------|-------------|
| messages.list | query | Yes | List messages with pagination |
| messages.get | query | Yes | Get single message |
| messages.send | mutation | Yes | Send text message |
| messages.sendMedia | mutation | Yes | Send media message |
| messages.edit | mutation | Yes | Edit message (sender only) |
| messages.remove | mutation | Yes | Soft delete message |
| messages.generateUploadUrl | mutation | Yes | Generate upload URL |
| messages.getStorageUrl | query | No | Get file URL |

### 5.4 Keys (E2EE)
| Function | Type | Auth | Description |
|----------|------|------|-------------|
| keys.registerKeys | mutation | Yes | Register device keys |
| keys.getKeyBundle | query | Yes | Get user's public key bundle |
| keys.consumePreKey | mutation | Yes | Mark pre-key as used |
| keys.getMyKeys | query | Yes | Get own encrypted private keys |
| keys.hasKeys | query | No | Check if user has initialized keys |
| keys.replenishPreKeys | mutation | Yes | Add more one-time pre-keys |

---

## 6. Test Coverage Requirements

### 6.1 E2E Test Matrix

| Feature Area | Tests | Status |
|--------------|-------|--------|
| Home Page | 8 | New |
| Sign Up | 7 | Existing + Enhanced |
| Sign In | 6 | Existing + Enhanced |
| Protected Routes | 5 | Existing + Enhanced |
| User Header | 6 | Existing + Enhanced |
| Chat Sidebar | 8 | New + Existing |
| Create Chat | 8 | Existing + Enhanced |
| Chat View | 6 | New + Existing |
| Messaging | 8 | Existing + Enhanced |
| Settings | 12 | Existing + Enhanced |
| Account Deletion | 6 | Existing |
| Goodbye Page | 4 | New |
| Navigation | 8 | New |
| Session | 4 | Existing |
| Accessibility | 8 | New |
| Edge Cases | 10 | New |
| **Total** | **~104** | |
