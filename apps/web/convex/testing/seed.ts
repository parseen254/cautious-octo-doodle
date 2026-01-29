import type { MutationCtx } from "../_generated/server";
import { TEST_USERS, TEST_CHATS } from "./fixtures";
import type { Id } from "../_generated/dataModel";

type SeedContext = {
  db: MutationCtx["db"];
};

/**
 * Seed basic test users
 */
export async function seedUsers(ctx: SeedContext) {
  const aliceId = await ctx.db.insert("users", TEST_USERS.alice);
  const bobId = await ctx.db.insert("users", TEST_USERS.bob);
  const charlieId = await ctx.db.insert("users", TEST_USERS.charlie);

  return { aliceId, bobId, charlieId };
}

/**
 * Seed a direct chat between two users
 */
export async function seedDirectChat(
  ctx: SeedContext,
  user1Id: Id<"users">,
  user2Id: Id<"users">
) {
  const now = Date.now();

  const chatId = await ctx.db.insert("chats", {
    ...TEST_CHATS.directChat,
    createdAt: now,
  });

  await ctx.db.insert("chat_members", {
    chatId,
    userId: user1Id,
    role: "admin",
    joinedAt: now,
  });

  await ctx.db.insert("chat_members", {
    chatId,
    userId: user2Id,
    role: "member",
    joinedAt: now,
  });

  return { chatId };
}

/**
 * Seed a group chat with multiple users
 */
export async function seedGroupChat(
  ctx: SeedContext,
  adminId: Id<"users">,
  memberIds: Id<"users">[]
) {
  const now = Date.now();

  const chatId = await ctx.db.insert("chats", {
    ...TEST_CHATS.groupChat,
    ownerId: adminId,
    createdAt: now,
  });

  // Add admin
  await ctx.db.insert("chat_members", {
    chatId,
    userId: adminId,
    role: "admin",
    joinedAt: now,
  });

  // Add members
  for (const memberId of memberIds) {
    await ctx.db.insert("chat_members", {
      chatId,
      userId: memberId,
      role: "member",
      joinedAt: now,
    });
  }

  return { chatId };
}

/**
 * Seed a channel (only admins can post)
 */
export async function seedChannel(
  ctx: SeedContext,
  adminId: Id<"users">,
  memberIds: Id<"users">[]
) {
  const now = Date.now();

  const chatId = await ctx.db.insert("chats", {
    ...TEST_CHATS.channelChat,
    ownerId: adminId,
    createdAt: now,
  });

  // Add admin
  await ctx.db.insert("chat_members", {
    chatId,
    userId: adminId,
    role: "admin",
    joinedAt: now,
  });

  // Add members (read-only)
  for (const memberId of memberIds) {
    await ctx.db.insert("chat_members", {
      chatId,
      userId: memberId,
      role: "member",
      joinedAt: now,
    });
  }

  return { chatId };
}

/**
 * Seed messages in a chat
 */
export async function seedMessages(
  ctx: SeedContext,
  chatId: Id<"chats">,
  senderId: Id<"users">,
  count: number = 5
) {
  const messageIds: Id<"messages">[] = [];
  const baseTime = Date.now();

  for (let i = 0; i < count; i++) {
    const messageId = await ctx.db.insert("messages", {
      chatId,
      senderId,
      content: `Test message ${i + 1}`,
      contentType: "text",
      createdAt: baseTime + i * 1000, // 1 second apart
    });
    messageIds.push(messageId);
  }

  // Update chat's last message time
  await ctx.db.patch(chatId, {
    lastMessageAt: baseTime + (count - 1) * 1000,
  });

  return { messageIds };
}

/**
 * Seed all test data (users, chats, messages)
 * Useful for comprehensive tests
 */
export async function seedAllTestData(ctx: SeedContext) {
  // Create users
  const { aliceId, bobId, charlieId } = await seedUsers(ctx);

  // Create direct chat between Alice and Bob
  const { chatId: directChatId } = await seedDirectChat(ctx, aliceId, bobId);

  // Create group chat with all users
  const { chatId: groupChatId } = await seedGroupChat(ctx, aliceId, [
    bobId,
    charlieId,
  ]);

  // Create channel with Alice as admin
  const { chatId: channelId } = await seedChannel(ctx, aliceId, [
    bobId,
    charlieId,
  ]);

  // Add some messages
  await seedMessages(ctx, directChatId, aliceId, 3);
  await seedMessages(ctx, directChatId, bobId, 2);
  await seedMessages(ctx, groupChatId, aliceId, 5);

  return {
    users: { aliceId, bobId, charlieId },
    chats: { directChatId, groupChatId, channelId },
  };
}
