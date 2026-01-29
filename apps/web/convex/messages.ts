import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  authenticatedMutation,
  authenticatedQuery,
  requireChatMember,
} from "./middleware/auth";
import type { Id } from "./_generated/dataModel";

/**
 * List messages in a chat with pagination
 */
export const list = authenticatedQuery({
  args: {
    chatId: v.id("chats"),
    limit: v.optional(v.number()),
    cursor: v.optional(v.number()),
  },
  handler: async (ctx, args, auth) => {
    // Verify membership
    await requireChatMember(ctx, args.chatId);

    const limit = args.limit ?? 50;

    let messagesQuery = ctx.db
      .query("messages")
      .withIndex("by_chat", (q) => q.eq("chatId", args.chatId));

    // Apply cursor if provided
    if (args.cursor) {
      messagesQuery = messagesQuery.filter((q) =>
        q.lt(q.field("createdAt"), args.cursor!)
      );
    }

    const messages = await messagesQuery
      .order("desc")
      .take(limit + 1);

    // Check if there are more messages
    const hasMore = messages.length > limit;
    const result = hasMore ? messages.slice(0, limit) : messages;

    // Fetch sender info for each message
    const messagesWithSenders = await Promise.all(
      result.map(async (message) => {
        const sender = await ctx.db.get(message.senderId);
        return {
          ...message,
          sender: sender
            ? { _id: sender._id, name: sender.name, image: sender.image }
            : null,
        };
      })
    );

    // Reverse to get chronological order
    messagesWithSenders.reverse();

    return {
      messages: messagesWithSenders,
      hasMore,
      nextCursor: hasMore ? result[result.length - 1].createdAt : null,
    };
  },
});

/**
 * Get a single message by ID
 */
export const get = authenticatedQuery({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args, auth) => {
    const message = await ctx.db.get(args.messageId);
    if (!message) {
      throw new Error("Message not found");
    }

    // Verify membership
    await requireChatMember(ctx, message.chatId);

    const sender = await ctx.db.get(message.senderId);

    return {
      ...message,
      sender: sender
        ? { _id: sender._id, name: sender.name, image: sender.image }
        : null,
    };
  },
});

/**
 * Send a text message
 */
export const send = authenticatedMutation({
  args: {
    chatId: v.id("chats"),
    content: v.string(),
  },
  handler: async (ctx, args, auth) => {
    if (!args.content.trim()) {
      throw new Error("Message content cannot be empty");
    }

    const { membership } = await requireChatMember(ctx, args.chatId);

    // Check channel permissions
    const chat = await ctx.db.get(args.chatId);
    if (chat?.type === "channel" && membership.role !== "admin") {
      throw new Error("Only admins can post in channels");
    }

    const now = Date.now();

    // Create message
    const messageId = await ctx.db.insert("messages", {
      chatId: args.chatId,
      senderId: auth.userId,
      content: args.content,
      contentType: "text",
      createdAt: now,
    });

    // Update chat's last message timestamp
    await ctx.db.patch(args.chatId, {
      lastMessageAt: now,
    });

    // Update sender's last read
    await ctx.db.patch(membership._id, {
      lastReadAt: now,
    });

    return messageId;
  },
});

/**
 * Send a media message (image, audio, file)
 */
export const sendMedia = authenticatedMutation({
  args: {
    chatId: v.id("chats"),
    storageId: v.id("_storage"),
    contentType: v.union(
      v.literal("image"),
      v.literal("audio"),
      v.literal("file")
    ),
    caption: v.optional(v.string()),
  },
  handler: async (ctx, args, auth) => {
    const { membership } = await requireChatMember(ctx, args.chatId);

    // Check channel permissions
    const chat = await ctx.db.get(args.chatId);
    if (chat?.type === "channel" && membership.role !== "admin") {
      throw new Error("Only admins can post in channels");
    }

    const now = Date.now();

    // Create message
    const messageId = await ctx.db.insert("messages", {
      chatId: args.chatId,
      senderId: auth.userId,
      content: args.caption,
      contentType: args.contentType,
      storageId: args.storageId,
      createdAt: now,
    });

    // Update chat's last message timestamp
    await ctx.db.patch(args.chatId, {
      lastMessageAt: now,
    });

    // Update sender's last read
    await ctx.db.patch(membership._id, {
      lastReadAt: now,
    });

    return messageId;
  },
});

/**
 * Edit a message
 */
export const edit = authenticatedMutation({
  args: {
    messageId: v.id("messages"),
    content: v.string(),
  },
  handler: async (ctx, args, auth) => {
    const message = await ctx.db.get(args.messageId);
    if (!message) {
      throw new Error("Message not found");
    }

    // Only sender can edit
    if (message.senderId !== auth.userId) {
      throw new Error("You can only edit your own messages");
    }

    // Can only edit text messages
    if (message.contentType !== "text") {
      throw new Error("Only text messages can be edited");
    }

    await ctx.db.patch(args.messageId, {
      content: args.content,
      editedAt: Date.now(),
    });
  },
});

/**
 * Delete a message (soft delete)
 */
export const remove = authenticatedMutation({
  args: {
    messageId: v.id("messages"),
  },
  handler: async (ctx, args, auth) => {
    const message = await ctx.db.get(args.messageId);
    if (!message) {
      throw new Error("Message not found");
    }

    // Sender or chat admin can delete
    const isOwner = message.senderId === auth.userId;
    if (!isOwner) {
      const membership = await ctx.db
        .query("chat_members")
        .withIndex("by_chat_user", (q) =>
          q.eq("chatId", message.chatId).eq("userId", auth.userId)
        )
        .first();

      if (!membership || membership.role !== "admin") {
        throw new Error("You can only delete your own messages");
      }
    }

    await ctx.db.patch(args.messageId, {
      deleted: true,
      content: undefined,
      storageId: undefined,
    });
  },
});

/**
 * Generate upload URL for media
 */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    // Require auth
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Get storage URL for a file
 */
export const getStorageUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId);
  },
});
