import { convexTest } from "convex-test";
import { expect, test, describe, beforeEach } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";
import { TEST_USERS, TEST_CHATS } from "../testing/fixtures";

// Import all modules needed for testing
import * as chats from "../chats";
import * as messages from "../messages";
import * as users from "../users";

const modules = { chats, messages, users };

describe("Auth Middleware", () => {
  describe("requireAuth", () => {
    test("should reject unauthenticated requests", async () => {
      const t = convexTest(schema, modules);

      // Calling an authenticated query without identity should throw
      await expect(
        t.query(api.users.getCurrentUser, {})
      ).rejects.toThrow();
    });

    test("should allow authenticated requests", async () => {
      const t = convexTest(schema, modules);

      // Create a user first
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });
      });

      // Query with identity
      const user = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .query(api.users.getCurrentUser, {});

      expect(user).toBeDefined();
      expect(user?.email).toBe(TEST_USERS.alice.email);
    });
  });

  describe("requireChatMember", () => {
    test("should allow chat members to access chat", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create users and a chat
      const { aliceId, chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "direct",
          createdBy: aliceId,
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        return { aliceId, chatId };
      });

      // Alice should be able to get chat messages
      const messages = await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .query(api.messages.list, { chatId });

      expect(messages).toEqual([]);
    });

    test("should reject non-members from accessing chat", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create users and a chat without Bob as member
      const { chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          betterAuthUserId: TEST_USERS.alice.betterAuthUserId,
        });

        // Create Bob but don't add to chat
        await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          betterAuthUserId: TEST_USERS.bob.betterAuthUserId,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "direct",
          createdBy: aliceId,
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        return { chatId };
      });

      // Bob should NOT be able to get chat messages
      await expect(
        t
          .withIdentity({ subject: TEST_USERS.bob.betterAuthUserId })
          .query(api.messages.list, { chatId })
      ).rejects.toThrow("Not a member of this chat");
    });
  });

  describe("requireChatAdmin", () => {
    test("should allow admins to perform admin actions", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create a group chat with Alice as admin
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

        return { aliceId, bobId, chatId };
      });

      // Alice should be able to add Bob to the group
      await t
        .withIdentity({ subject: TEST_USERS.alice.betterAuthUserId })
        .mutation(api.chats.addMember, { chatId, userId: bobId, role: "member" });

      // Verify Bob was added
      const members = await t.run(async (ctx) => {
        return await ctx.db
          .query("chat_members")
          .withIndex("by_chat", (q) => q.eq("chatId", chatId))
          .collect();
      });

      expect(members).toHaveLength(2);
    });

    test("should reject non-admins from admin actions", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create a group chat with Bob as regular member
      const { charlieId, chatId } = await t.run(async (ctx) => {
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

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          createdBy: aliceId,
        });

        // Alice is admin
        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        // Bob is just a member
        await ctx.db.insert("chat_members", {
          chatId,
          userId: bobId,
          role: "member",
          joinedAt: Date.now(),
        });

        return { charlieId, chatId };
      });

      // Bob should NOT be able to add Charlie (he's not admin)
      await expect(
        t
          .withIdentity({ subject: TEST_USERS.bob.betterAuthUserId })
          .mutation(api.chats.addMember, { chatId, userId: charlieId, role: "member" })
      ).rejects.toThrow("Must be chat admin");
    });
  });
});
