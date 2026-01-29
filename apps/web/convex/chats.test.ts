import { convexTest } from "convex-test";
import { expect, test, describe } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { TEST_USERS, TEST_CHATS } from "./testing/fixtures";

import * as chats from "./chats";
import * as messages from "./messages";
import * as users from "./users";

const modules = { chats, messages, users };

describe("Chats", () => {
  describe("createDirect", () => {
    test("should create a direct chat between two users", async () => {
      const t = convexTest(schema, modules);

      // Setup users
      const { aliceId, bobId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          betterAuthUserId: TEST_USERS.bob.betterAuthUserId,
        });

        return { aliceId, bobId };
      });

      // Create direct chat
      const chatId = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.createDirect, { otherUserId: bobId });

      expect(chatId).toBeDefined();

      // Verify chat was created
      const chat = await t.run(async (ctx) => {
        return await ctx.db.get(chatId);
      });

      expect(chat?.type).toBe("direct");
    });

    test("should not create duplicate direct chats", async () => {
      const t = convexTest(schema, modules);

      // Setup users
      const { aliceId, bobId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          betterAuthUserId: TEST_USERS.bob.betterAuthUserId,
        });

        return { aliceId, bobId };
      });

      // Create first direct chat
      const chatId1 = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.createDirect, { otherUserId: bobId });

      // Try to create second direct chat - should return same ID
      const chatId2 = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.createDirect, { otherUserId: bobId });

      expect(chatId1).toEqual(chatId2);
    });
  });

  describe("createGroup", () => {
    test("should create a group chat with members", async () => {
      const t = convexTest(schema, modules);

      // Setup users
      const { bobId, charlieId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          betterAuthUserId: TEST_USERS.bob.betterAuthUserId,
        });

        const charlieId = await ctx.db.insert("users", {
          email: TEST_USERS.charlie.email,
          name: TEST_USERS.charlie.name,
          betterAuthUserId: TEST_USERS.charlie.betterAuthUserId,
        });

        return { aliceId, bobId, charlieId };
      });

      // Create group chat
      const chatId = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.createGroup, {
          name: "Test Group",
          memberIds: [bobId, charlieId],
        });

      expect(chatId).toBeDefined();

      // Verify chat and members
      const [chat, members] = await t.run(async (ctx) => {
        const chat = await ctx.db.get(chatId);
        const members = await ctx.db
          .query("chat_members")
          .withIndex("by_chat", (q) => q.eq("chatId", chatId))
          .collect();
        return [chat, members];
      });

      expect(chat?.type).toBe("group");
      expect(chat?.name).toBe("Test Group");
      expect(members).toHaveLength(3); // Alice (admin) + Bob + Charlie
    });
  });

  describe("createChannel", () => {
    test("should create a public channel", async () => {
      const t = convexTest(schema, modules);

      // Setup user
      await t.run(async (ctx) => {
        await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });
      });

      // Create channel
      const chatId = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.createChannel, {
          name: "general",
          description: "General discussion",
          isPrivate: false,
        });

      expect(chatId).toBeDefined();

      // Verify channel
      const chat = await t.run(async (ctx) => {
        return await ctx.db.get(chatId);
      });

      expect(chat?.type).toBe("channel");
      expect(chat?.name).toBe("general");
      expect(chat?.isPrivate).toBe(false);
    });
  });

  describe("listUserChats", () => {
    test("should list all chats for a user", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create user with multiple chats
      await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          betterAuthUserId: TEST_USERS.bob.betterAuthUserId,
        });

        // Create direct chat
        const directChatId = await ctx.db.insert("chats", {
          type: "direct",
          createdBy: aliceId,
        });

        await ctx.db.insert("chat_members", {
          chatId: directChatId,
          userId: aliceId,
          role: "member",
          joinedAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId: directChatId,
          userId: bobId,
          role: "member",
          joinedAt: Date.now(),
        });

        // Create group chat
        const groupChatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          createdBy: aliceId,
        });

        await ctx.db.insert("chat_members", {
          chatId: groupChatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });
      });

      // List chats
      const chats = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .query(api.chats.listUserChats, {});

      expect(chats).toHaveLength(2);
    });
  });

  describe("addMember", () => {
    test("should allow admin to add members to group", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { bobId, chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          betterAuthUserId: TEST_USERS.bob.betterAuthUserId,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          createdBy: aliceId,
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        return { bobId, chatId };
      });

      // Add member
      await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.addMember, { chatId, userId: bobId, role: "member" });

      // Verify
      const members = await t.run(async (ctx) => {
        return await ctx.db
          .query("chat_members")
          .withIndex("by_chat", (q) => q.eq("chatId", chatId))
          .collect();
      });

      expect(members).toHaveLength(2);
    });
  });

  describe("removeMember", () => {
    test("should allow admin to remove members from group", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { bobId, chatId, bobMemberId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          betterAuthUserId: TEST_USERS.bob.betterAuthUserId,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          createdBy: aliceId,
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        const bobMemberId = await ctx.db.insert("chat_members", {
          chatId,
          userId: bobId,
          role: "member",
          joinedAt: Date.now(),
        });

        return { bobId, chatId, bobMemberId };
      });

      // Remove member
      await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.removeMember, { chatId, userId: bobId });

      // Verify
      const members = await t.run(async (ctx) => {
        return await ctx.db
          .query("chat_members")
          .withIndex("by_chat", (q) => q.eq("chatId", chatId))
          .collect();
      });

      expect(members).toHaveLength(1);
    });
  });
});
