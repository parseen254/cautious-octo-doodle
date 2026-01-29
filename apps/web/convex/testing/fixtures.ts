/**
 * Test fixtures for database seeding
 * Use these constants in tests for consistent data
 */

/**
 * Test users
 */
export const TEST_USERS = {
  alice: {
    authId: "auth-alice-123",
    name: "Alice Johnson",
    email: "alice@test.com",
    createdAt: 1704067200000, // 2024-01-01
  },
  bob: {
    authId: "auth-bob-456",
    name: "Bob Smith",
    email: "bob@test.com",
    createdAt: 1704067200000,
  },
  charlie: {
    authId: "auth-charlie-789",
    name: "Charlie Brown",
    email: "charlie@test.com",
    createdAt: 1704067200000,
  },
} as const;

/**
 * Test chats
 */
export const TEST_CHATS = {
  directChat: {
    type: "direct" as const,
    createdAt: 1704067200000,
  },
  groupChat: {
    type: "group" as const,
    name: "Test Group",
    description: "A test group chat",
    createdAt: 1704067200000,
  },
  channelChat: {
    type: "channel" as const,
    name: "Announcements",
    description: "Official announcements channel",
    createdAt: 1704067200000,
  },
} as const;

/**
 * Test messages
 */
export const TEST_MESSAGES = {
  textMessage: {
    content: "Hello, world!",
    contentType: "text" as const,
  },
  imageMessage: {
    contentType: "image" as const,
    content: "Check out this image",
  },
} as const;
