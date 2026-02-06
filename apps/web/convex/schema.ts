import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Database schema for the chat application.
 * 
 * Tables:
 * - users: User profiles linked to auth
 * - chats: Chat rooms (direct, group, channel)
 * - messages: Messages within chats (with E2EE support)
 * - chat_members: Membership and roles in chats
 * - identity_keys: Long-term identity keys for E2EE (Signal-style)
 * - prekeys: One-time pre-keys for session establishment
 * - sessions: E2EE sessions between users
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
    /** Whether user has completed E2EE key setup */
    keysInitialized: v.optional(v.boolean()),
  })
    .index("by_authId", ["authId"])
    .index("by_email", ["email"]),

  /**
   * Identity keys - Long-term X25519 identity key pairs for E2EE
   * Public keys are shared; private keys encrypted with user passphrase
   */
  identity_keys: defineTable({
    /** Owner user ID */
    userId: v.id("users"),
    /** Device identifier (supports multi-device) */
    deviceId: v.string(),
    /** Public identity key (base64) */
    publicKey: v.string(),
    /** Encrypted private identity key (base64, encrypted with user key) */
    encryptedPrivateKey: v.string(),
    /** Nonce used for private key encryption */
    nonce: v.string(),
    /** Salt for key derivation */
    salt: v.string(),
    /** Registration timestamp */
    createdAt: v.number(),
    /** Whether this is the primary device */
    isPrimary: v.optional(v.boolean()),
  })
    .index("by_user", ["userId"])
    .index("by_user_device", ["userId", "deviceId"]),

  /**
   * Pre-keys - One-time keys for session establishment (Signal X3DH-style)
   */
  prekeys: defineTable({
    /** Owner user ID */
    userId: v.id("users"),
    /** Device identifier */
    deviceId: v.string(),
    /** Pre-key ID (for identification) */
    keyId: v.number(),
    /** Public pre-key (base64) */
    publicKey: v.string(),
    /** Encrypted private pre-key */
    encryptedPrivateKey: v.string(),
    /** Whether this key has been used */
    used: v.optional(v.boolean()),
    /** Creation timestamp */
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_device", ["userId", "deviceId"])
    .index("by_user_available", ["userId", "used"]),

  /**
   * Signed pre-keys - Medium-term keys signed by identity key
   */
  signed_prekeys: defineTable({
    /** Owner user ID */
    userId: v.id("users"),
    /** Device identifier */
    deviceId: v.string(),
    /** Signed pre-key ID */
    keyId: v.number(),
    /** Public signed pre-key (base64) */
    publicKey: v.string(),
    /** Encrypted private signed pre-key */
    encryptedPrivateKey: v.string(),
    /** Signature by identity key */
    signature: v.string(),
    /** Creation timestamp */
    createdAt: v.number(),
    /** Expiration timestamp */
    expiresAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_user_device", ["userId", "deviceId"]),

  /**
   * E2EE Sessions - Established encrypted sessions between users
   */
  sessions: defineTable({
    /** Local user ID */
    localUserId: v.id("users"),
    /** Local device ID */
    localDeviceId: v.string(),
    /** Remote user ID */
    remoteUserId: v.id("users"),
    /** Remote device ID */
    remoteDeviceId: v.string(),
    /** Encrypted session state (Double Ratchet state) */
    encryptedState: v.string(),
    /** Session creation timestamp */
    createdAt: v.number(),
    /** Last activity timestamp */
    lastActivityAt: v.number(),
  })
    .index("by_local_user", ["localUserId"])
    .index("by_pair", ["localUserId", "localDeviceId", "remoteUserId", "remoteDeviceId"]),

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
    /** Whether E2EE is enabled for this chat */
    encrypted: v.optional(v.boolean()),
  })
    .index("by_type", ["type"])
    .index("by_lastMessage", ["lastMessageAt"]),

  /**
   * Messages within chats - supports both plaintext and E2EE
   */
  messages: defineTable({
    /** Parent chat */
    chatId: v.id("chats"),
    /** Sender user */
    senderId: v.id("users"),
    /** Sender device ID (for E2EE) */
    senderDeviceId: v.optional(v.string()),
    /** Text content (for plaintext messages) */
    content: v.optional(v.string()),
    /** Encrypted content (base64, for E2EE messages) */
    encryptedContent: v.optional(v.string()),
    /** Encryption nonce (base64) */
    encryptionNonce: v.optional(v.string()),
    /** Per-recipient encrypted keys (for group E2EE) */
    recipientKeys: v.optional(v.array(v.object({
      userId: v.id("users"),
      deviceId: v.string(),
      encryptedKey: v.string(),
    }))),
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
