import { convexTest } from "convex-test";
import { expect, test, describe } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { TEST_USERS } from "./testing/fixtures";

const modules = import.meta.glob("./**/*.ts");

describe("Messages", () => {
  describe("send", () => {
    test("should send a message to a chat", async () => {
      const t = convexTest(schema, modules);

      // Setup: Create users and a direct chat
      const { chatId } = await t.run(async (ctx) => {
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
          type: "direct",
          createdAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "member",
          joinedAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: bobId,
          role: "member",
          joinedAt: Date.now(),
        });

        return { chatId };
      });

      // Send message
      const messageId = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.messages.send, {
          chatId,
          content: "Hello, Bob!",
        });

      expect(messageId).toBeDefined();

      // Verify message
      const message = await t.run(async (ctx) => {
        return await ctx.db.get(messageId);
      });

      expect(message?.content).toBe("Hello, Bob!");
      expect(message?.chatId).toEqual(chatId);
    });

    test("should update chat lastMessageAt on send", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { chatId } = await t.run(async (ctx) => {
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
          role: "member",
          joinedAt: Date.now(),
        });

        return { chatId };
      });

      // Send message
      await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.messages.send, {
          chatId,
          content: "Test message",
        });

      // Verify lastMessageAt was updated
      const chat = await t.run(async (ctx) => {
        return await ctx.db.get(chatId);
      });

      expect(chat?.lastMessageAt).toBeDefined();
    });
  });

  describe("list", () => {
    test("should list messages in chronological order", async () => {
      const t = convexTest(schema, modules);

      // Setup with multiple messages
      const { chatId } = await t.run(async (ctx) => {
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
          role: "member",
          joinedAt: Date.now(),
        });

        // Insert messages with different timestamps
        await ctx.db.insert("messages", {
          contentType: "text",
          chatId,
          senderId: aliceId,
          content: "First message",
          createdAt: Date.now() - 2000,
        });

        await ctx.db.insert("messages", {
          contentType: "text",
          chatId,
          senderId: aliceId,
          content: "Second message",
          createdAt: Date.now() - 1000,
        });

        await ctx.db.insert("messages", {
          contentType: "text",
          chatId,
          senderId: aliceId,
          content: "Third message",
          createdAt: Date.now(),
        });

        return { chatId };
      });

      // List messages
      const result = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .query(api.messages.list, { chatId });

      expect(result.messages).toHaveLength(3);
      expect(result.messages[0].content).toBe("First message");
      expect(result.messages[2].content).toBe("Third message");
    });

    test("should respect pagination limit", async () => {
      const t = convexTest(schema, modules);

      // Setup with many messages
      const { chatId } = await t.run(async (ctx) => {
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
          role: "member",
          joinedAt: Date.now(),
        });

        // Insert 25 messages
        for (let i = 0; i < 25; i++) {
          await ctx.db.insert("messages", {
          contentType: "text",
            chatId,
            senderId: aliceId,
            content: `Message ${i}`,
            createdAt: Date.now() - (25 - i) * 1000,
          });
        }

        return { chatId };
      });

      // List messages with limit
      const result = await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .query(api.messages.list, { chatId, limit: 10 });

      expect(result.messages).toHaveLength(10);
    });
  });

  describe("update", () => {
    test("should update message content", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { chatId, messageId } = await t.run(async (ctx) => {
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
          role: "member",
          joinedAt: Date.now(),
        });

        const messageId = await ctx.db.insert("messages", {
          contentType: "text",
          chatId,
          senderId: aliceId,
          content: "Original message",
          createdAt: Date.now(),
        });

        return { chatId, messageId };
      });

      // Update message
      await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.messages.edit, {
          messageId,
          content: "Updated message",
        });

      // Verify update
      const message = await t.run(async (ctx) => {
        return await ctx.db.get(messageId);
      });

      expect(message?.content).toBe("Updated message");
      expect(message?.editedAt).toBeDefined();
    });

    test("should not allow updating others' messages", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { messageId } = await t.run(async (ctx) => {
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
          type: "direct",
          createdAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: aliceId,
          role: "member",
          joinedAt: Date.now(),
        });

        await ctx.db.insert("chat_members", {
          chatId,
          userId: bobId,
          role: "member",
          joinedAt: Date.now(),
        });

        // Alice's message
        const messageId = await ctx.db.insert("messages", {
          contentType: "text",
          chatId,
          senderId: aliceId,
          content: "Alice's message",
          createdAt: Date.now(),
        });

        return { messageId };
      });

      // Bob tries to update Alice's message
      await expect(
        t
          .withIdentity({ subject: TEST_USERS.bob.authId })
          .mutation(api.messages.edit, {
            messageId,
            content: "Hacked!",
          })
      ).rejects.toThrow("You can only edit your own messages");
    });
  });

  describe("remove", () => {
    test("should delete a message", async () => {
      const t = convexTest(schema, modules);

      // Setup
      const { messageId } = await t.run(async (ctx) => {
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
          role: "member",
          joinedAt: Date.now(),
        });

        const messageId = await ctx.db.insert("messages", {
          contentType: "text",
          chatId,
          senderId: aliceId,
          content: "To be deleted",
          createdAt: Date.now(),
        });

        return { messageId };
      });

      // Delete message (soft delete)
      await t
        .withIdentity({ subject: TEST_USERS.alice.authId })
        .mutation(api.messages.remove, { messageId });

      // Verify soft deletion
      const message = await t.run(async (ctx) => {
        return await ctx.db.get(messageId);
      });

      expect(message).not.toBeNull();
      expect(message?.deleted).toBe(true);
    });
  });
});
