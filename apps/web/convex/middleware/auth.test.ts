import { convexTest } from "convex-test";
import { expect, test, describe, beforeEach } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";
import { TEST_USERS, TEST_CHATS } from "../testing/fixtures";

const modules = import.meta.glob("../**/*.ts");

describe("Auth Middleware", () => {
  describe("requireAuth", () => {
    test("should reject unauthenticated requests", async () => {
      const t = convexTest(schema, modules);

      // Calling an authenticated query without identity should throw
      await expect(
        t.query(api.users.me, {})
      ).rejects.toThrow();
    });

    test("should allow authenticated requests", async () => {
      const t = convexTest(schema, modules);

      // Create a user first
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          authId: TEST_USERS.alice.authId,
          createdAt: TEST_USERS.alice.createdAt,
        });
      });

      // Query with identity
      const user = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .query(api.users.me, {});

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
          authId: TEST_USERS.alice.authId,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "direct",
          createdAt: Date.now(),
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
      const result = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .query(api.messages.list, { chatId });

      expect(result.messages).toEqual([]);
    });

    test("should reject non-members from accessing chat", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create users and a chat without Bob as member
      const { chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          authId: TEST_USERS.alice.authId,
          createdAt: TEST_USERS.alice.createdAt,
        });

        // Create Bob but don't add to chat
        await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          authId: TEST_USERS.bob.authId,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "direct",
          createdAt: Date.now(),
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
          .withIdentity({ subject: TEST_USERS.bob.authId })
          .query(api.messages.list, { chatId })
      ).rejects.toThrow("Forbidden: You are not a member of this chat");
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
          authId: TEST_USERS.alice.authId,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          authId: TEST_USERS.bob.authId,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          createdAt: Date.now(),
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
        .withIdentity({ subject: TEST_USERS.alice.authId })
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
          authId: TEST_USERS.alice.authId,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          authId: TEST_USERS.bob.authId,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const charlieId = await ctx.db.insert("users", {
          email: TEST_USERS.charlie.email,
          name: TEST_USERS.charlie.name,
          authId: TEST_USERS.charlie.authId,
          createdAt: TEST_USERS.charlie.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          createdAt: Date.now(),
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
          .withIdentity({ subject: TEST_USERS.bob.authId })
          .mutation(api.chats.addMember, { chatId, userId: charlieId, role: "member" })
      ).rejects.toThrow("Forbidden: You must be an admin of this chat");
    });
  });
});
