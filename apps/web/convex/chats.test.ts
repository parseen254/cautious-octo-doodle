import { convexTest } from "convex-test";
import { expect, test, describe } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { TEST_USERS } from "./testing/fixtures";

const modules = import.meta.glob("./**/*.ts");

describe("Chats", () => {
  describe("create - direct", () => {
    test("should create a direct chat between two users", async () => {
      const t = convexTest(schema, modules);

      // Setup users
      const { bobId } = await t.run(async (ctx) => {
        await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        return { bobId };
      });

      // Create direct chat using the unified create mutation
      const chatId = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.chats.create, { type: "direct", memberIds: [bobId] });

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
      const { bobId } = await t.run(async (ctx) => {
        await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        return { bobId };
      });

      // Create first direct chat
      const chatId1 = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.chats.create, { type: "direct", memberIds: [bobId] });

      // Try to create second direct chat - should return same ID
      const chatId2 = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.chats.create, { type: "direct", memberIds: [bobId] });

      expect(chatId1).toEqual(chatId2);
    });
  });

  describe("create - group", () => {
    test("should create a group chat with members", async () => {
      const t = convexTest(schema, modules);

      // Setup users
      const { bobId, charlieId } = await t.run(async (ctx) => {
        await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const charlieId = await ctx.db.insert("users", {
          authId: TEST_USERS.charlie.authId,
          email: TEST_USERS.charlie.email,
          name: TEST_USERS.charlie.name,
          createdAt: TEST_USERS.charlie.createdAt,
        });

        return { bobId, charlieId };
      });

      // Create group chat
      const chatId = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.chats.create, {
          type: "group",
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
        return [chat, members] as const;
      });

      expect(chat?.type).toBe("group");
      expect(chat?.name).toBe("Test Group");
      expect(members).toHaveLength(3); // Alice (admin) + Bob + Charlie
    });
  });

  describe("create - channel", () => {
    test("should create a public channel", async () => {
      const t = convexTest(schema, modules);

      // Setup user
      await t.run(async (ctx) => {
        await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });
      });

      // Create channel
      const chatId = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.chats.create, {
          type: "channel",
          name: "general",
          description: "General discussion",
        });

      expect(chatId).toBeDefined();

      // Verify channel
      const chat = await t.run(async (ctx) => {
        return await ctx.db.get(chatId);
      });

      expect(chat?.type).toBe("channel");
      expect(chat?.name).toBe("general");
    });
  });

  describe("list", () => {
    test("should list all chats for a user", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create user with multiple chats
      await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        // Create direct chat
        const directChatId = await ctx.db.insert("chats", {
          type: "direct",
          createdAt: Date.now(),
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
          ownerId: aliceId,
          createdAt: Date.now(),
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
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .query(api.chats.list, {});

      expect(chats).toHaveLength(2);
    });

    test("should not list chats user is not a member of", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create Alice's chat that Bob is not a member of
      await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        // Create group chat with only Alice
        const groupChatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Alice Only",
          ownerId: aliceId,
          createdAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId: groupChatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });
      });

      // Bob lists chats - should be empty
      const chats = await t
        .withIdentity({ subject: TEST_USERS.bob.authId })
        .query(api.chats.list, {});

      expect(chats).toHaveLength(0);
    });
  });

  describe("get", () => {
    test("should get a chat with members", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          ownerId: aliceId,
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

      // Get chat
      const chat = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .query(api.chats.get, { chatId });

      expect(chat).toBeDefined();
      expect(chat?.name).toBe("Test Group");
      expect(chat?.members).toHaveLength(1);
    });

    test("should reject non-members from getting chat", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create Alice's chat
      const { chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Alice Only",
          ownerId: aliceId,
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

      // Bob tries to get Alice's chat - should fail
      await expect(
        t
          .withIdentity({ subject: TEST_USERS.bob.authId })
          .query(api.chats.get, { chatId })
      ).rejects.toThrow();
    });
  });

  describe("addMember", () => {
    test("should allow admin to add members to group", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { bobId, chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          ownerId: aliceId,
          createdAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        return { bobId, chatId };
      });

      // Alice adds Bob
      await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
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

    test("should reject non-admins from adding members", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { charlieId, chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const charlieId = await ctx.db.insert("users", {
          authId: TEST_USERS.charlie.authId,
          email: TEST_USERS.charlie.email,
          name: TEST_USERS.charlie.name,
          createdAt: TEST_USERS.charlie.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          ownerId: aliceId,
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

      // Bob (non-admin) tries to add Charlie - should fail
      await expect(
        t
          .withIdentity({ subject: TEST_USERS.bob.authId })
          .mutation(api.chats.addMember, { chatId, userId: charlieId, role: "member" })
      ).rejects.toThrow();
    });
  });

  describe("removeMember", () => {
    test("should allow admin to remove members from group", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { bobId, chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          ownerId: aliceId,
          createdAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: bobId,
          role: "member",
          joinedAt: Date.now(),
        });

        return { bobId, chatId };
      });

      // Alice removes Bob
      await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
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

    test("should allow user to remove themselves", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { bobId, chatId } = await t.run(async (ctx) => {
        const aliceId = await ctx.db.insert("users", {
          authId: TEST_USERS.alice.authId,
          email: TEST_USERS.alice.email,
          name: TEST_USERS.alice.name,
          createdAt: TEST_USERS.alice.createdAt,
        });

        const bobId = await ctx.db.insert("users", {
          authId: TEST_USERS.bob.authId,
          email: TEST_USERS.bob.email,
          name: TEST_USERS.bob.name,
          createdAt: TEST_USERS.bob.createdAt,
        });

        const chatId = await ctx.db.insert("chats", {
          type: "group",
          name: "Test Group",
          ownerId: aliceId,
          createdAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "admin",
          joinedAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: bobId,
          role: "member",
          joinedAt: Date.now(),
        });

        return { bobId, chatId };
      });

      // Bob removes himself
      await t
        .withIdentity({ subject: TEST_USERS.bob.authId })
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
