import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  authenticatedMutation,
  authenticatedQuery,
  requireAuth,
  requireChatAdmin,
} from "./middleware/auth";
import type { Id } from "./_generated/dataModel";

/**
 * List all chats for the current user
 * Returns chats with unread counts and last message preview
 */
export const list = authenticatedQuery({
  args: {},
  handler: async (ctx, _args, auth) => {
    // Get all chat memberships for the user
    const memberships = await ctx.db
      .query("chat_members")
      .withIndex("by_user", (q) => q.eq("userId", auth.userId))
      .collect();

    const chatIds = memberships.map((m) => m.chatId);

    // Fetch chat details
    const chats = await Promise.all(
      chatIds.map(async (chatId) => {
        const chat = await ctx.db.get(chatId);
        if (!chat) return null;

        // Get last message
        const lastMessage = await ctx.db
          .query("messages")
          .withIndex("by_chat", (q) => q.eq("chatId", chatId))
          .order("desc")
          .first();

        // Get membership for unread count
        const membership = memberships.find((m) => m.chatId === chatId);
        
        // Count unread messages
        let unreadCount = 0;
        if (membership?.lastReadAt) {
          const unreadMessages = await ctx.db
            .query("messages")
            .withIndex("by_chat", (q) => q.eq("chatId", chatId))
            .filter((q) => q.gt(q.field("createdAt"), membership.lastReadAt!))
            .collect();
          unreadCount = unreadMessages.length;
        }

        return {
          ...chat,
          lastMessage,
          unreadCount,
          membership,
        };
      })
    );

    // Filter nulls and sort by last message
    return chats
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .sort((a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0));
  },
});

/**
 * Get a single chat by ID
 */
export const get = authenticatedQuery({
  args: { chatId: v.id("chats") },
  handler: async (ctx, args, auth) => {
    // Verify membership
    const membership = await ctx.db
      .query("chat_members")
      .withIndex("by_chat_user", (q) =>
        q.eq("chatId", args.chatId).eq("userId", auth.userId)
      )
      .first();

    if (!membership) {
      throw new Error("Forbidden: You are not a member of this chat");
    }

    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error("Chat not found");
    }

    // Get members
    const memberRecords = await ctx.db
      .query("chat_members")
      .withIndex("by_chat", (q) => q.eq("chatId", args.chatId))
      .collect();

    const members = await Promise.all(
      memberRecords.map(async (m) => {
        const user = await ctx.db.get(m.userId);
        return { ...m, user };
      })
    );

    return { ...chat, members, membership };
  },
});

/**
 * Create a new chat
 */
export const create = authenticatedMutation({
  args: {
    type: v.union(
      v.literal("direct"),
      v.literal("group"),
      v.literal("channel")
    ),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    memberIds: v.optional(v.array(v.id("users"))),
  },
  handler: async (ctx, args, auth) => {
    const now = Date.now();

    // Validate based on type
    if (args.type === "direct") {
      if (!args.memberIds || args.memberIds.length !== 1) {
        throw new Error("Direct chats require exactly one other member");
      }
      // Check if direct chat already exists
      const existingMemberships = await ctx.db
        .query("chat_members")
        .withIndex("by_user", (q) => q.eq("userId", auth.userId))
        .collect();

      for (const m of existingMemberships) {
        const chat = await ctx.db.get(m.chatId);
        if (chat?.type !== "direct") continue;

        const otherMember = await ctx.db
          .query("chat_members")
          .withIndex("by_chat", (q) => q.eq("chatId", m.chatId))
          .filter((q) => q.neq(q.field("userId"), auth.userId))
          .first();

        if (otherMember?.userId === args.memberIds[0]) {
          // Direct chat already exists
          return m.chatId;
        }
      }
    }

    if ((args.type === "group" || args.type === "channel") && !args.name) {
      throw new Error("Group and channel chats require a name");
    }

    // Create the chat
    const chatId = await ctx.db.insert("chats", {
      type: args.type,
      name: args.name,
      description: args.description,
      ownerId: auth.userId,
      createdAt: now,
    });

    // Add creator as admin
    await ctx.db.insert("chat_members", {
      chatId,
      userId: auth.userId,
      role: "admin",
      joinedAt: now,
    });

    // Add other members
    if (args.memberIds) {
      for (const memberId of args.memberIds) {
        if (memberId === auth.userId) continue; // Skip creator

        await ctx.db.insert("chat_members", {
          chatId,
          userId: memberId,
          role: args.type === "channel" ? "member" : "member",
          joinedAt: now,
        });
      }
    }

    return chatId;
  },
});

/**
 * Add a member to a chat (admin only for groups/channels)
 */
export const addMember = authenticatedMutation({
  args: {
    chatId: v.id("chats"),
    userId: v.id("users"),
    role: v.optional(v.union(v.literal("admin"), v.literal("member"))),
  },
  handler: async (ctx, args, auth) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error("Chat not found");
    }

    // Only admins can add members to groups/channels
    if (chat.type !== "direct") {
      await requireChatAdmin(ctx, args.chatId);
    }

    // Check if already a member
    const existing = await ctx.db
      .query("chat_members")
      .withIndex("by_chat_user", (q) =>
        q.eq("chatId", args.chatId).eq("userId", args.userId)
      )
      .first();

    if (existing) {
      throw new Error("User is already a member");
    }

    // Add member
    await ctx.db.insert("chat_members", {
      chatId: args.chatId,
      userId: args.userId,
      role: args.role ?? "member",
      joinedAt: Date.now(),
    });
  },
});

/**
 * Remove a member from a chat
 */
export const removeMember = authenticatedMutation({
  args: {
    chatId: v.id("chats"),
    userId: v.id("users"),
  },
  handler: async (ctx, args, auth) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error("Chat not found");
    }

    // Users can remove themselves, admins can remove others
    if (args.userId !== auth.userId) {
      await requireChatAdmin(ctx, args.chatId);
    }

    const membership = await ctx.db
      .query("chat_members")
      .withIndex("by_chat_user", (q) =>
        q.eq("chatId", args.chatId).eq("userId", args.userId)
      )
      .first();

    if (!membership) {
      throw new Error("User is not a member");
    }

    await ctx.db.delete(membership._id);
  },
});

/**
 * Mark a chat as read
 */
export const markAsRead = authenticatedMutation({
  args: {
    chatId: v.id("chats"),
  },
  handler: async (ctx, args, auth) => {
    const membership = await ctx.db
      .query("chat_members")
      .withIndex("by_chat_user", (q) =>
        q.eq("chatId", args.chatId).eq("userId", auth.userId)
      )
      .first();

    if (!membership) {
      throw new Error("You are not a member of this chat");
    }

    await ctx.db.patch(membership._id, {
      lastReadAt: Date.now(),
    });
  },
});
