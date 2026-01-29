import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Database schema for the chat application.
 * 
 * Tables:
 * - users: User profiles linked to auth
 * - chats: Chat rooms (direct, group, channel)
 * - messages: Messages within chats
 * - chat_members: Membership and roles in chats
 */
export default defineSchema({
  /**
   * User profiles - synced with Better Auth users
   */
  users: defineTable({
    /** Better Auth user ID (subject from token) */
    authId: v.string(),
    /** Display name */
    name: v.string(),
    /** Email address */
    email: v.string(),
    /** Profile image URL */
    image: v.optional(v.string()),
    /** Account creation timestamp */
    createdAt: v.number(),
  })
    .index("by_authId", ["authId"])
    .index("by_email", ["email"]),

  /**
   * Chat rooms - supports direct messages, groups, and channels
   */
  chats: defineTable({
    /** Chat type: direct (1:1), group (multi-user), channel (broadcast) */
    type: v.union(
      v.literal("direct"),
      v.literal("group"),
      v.literal("channel")
    ),
    /** Chat name (required for group/channel, optional for direct) */
    name: v.optional(v.string()),
    /** Chat description */
    description: v.optional(v.string()),
    /** Owner user ID (for groups/channels) */
    ownerId: v.optional(v.id("users")),
    /** Creation timestamp */
    createdAt: v.number(),
    /** Last message timestamp (for sorting) */
    lastMessageAt: v.optional(v.number()),
  })
    .index("by_type", ["type"])
    .index("by_lastMessage", ["lastMessageAt"]),

  /**
   * Messages within chats
   */
  messages: defineTable({
    /** Parent chat */
    chatId: v.id("chats"),
    /** Sender user */
    senderId: v.id("users"),
    /** Text content (for text messages) */
    content: v.optional(v.string()),
    /** Content type */
    contentType: v.union(
      v.literal("text"),
      v.literal("image"),
      v.literal("audio"),
      v.literal("file")
    ),
    /** Storage ID for media messages */
    storageId: v.optional(v.id("_storage")),
    /** Creation timestamp */
    createdAt: v.number(),
    /** Edit timestamp (if edited) */
    editedAt: v.optional(v.number()),
    /** Soft delete flag */
    deleted: v.optional(v.boolean()),
  })
    .index("by_chat", ["chatId", "createdAt"])
    .index("by_sender", ["senderId"]),

  /**
   * Chat membership and roles
   */
  chat_members: defineTable({
    /** Chat ID */
    chatId: v.id("chats"),
    /** User ID */
    userId: v.id("users"),
    /** Role: admin can manage, member can participate */
    role: v.union(v.literal("admin"), v.literal("member")),
    /** Joined timestamp */
    joinedAt: v.number(),
    /** Last read message timestamp */
    lastReadAt: v.optional(v.number()),
    /** Muted until timestamp */
    mutedUntil: v.optional(v.number()),
  })
    .index("by_chat", ["chatId"])
    .index("by_user", ["userId"])
    .index("by_chat_user", ["chatId", "userId"]),
});
