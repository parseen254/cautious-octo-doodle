import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "../_generated/server";
import type { UserIdentity } from "convex/server";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";

/**
 * Context with authenticated user
 */
export type AuthenticatedCtx = {
  user: UserIdentity;
  userId: Id<"users">;
  userDoc: Doc<"users">;
};

/**
 * Get the current user's identity and database record
 * Returns null if not authenticated
 */
export async function getAuthenticatedUser(
  ctx: QueryCtx | MutationCtx
): Promise<AuthenticatedCtx | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }

  // Find user in database by auth ID
  const userDoc = await ctx.db
    .query("users")
    .withIndex("by_authId", (q) => q.eq("authId", identity.subject))
    .first();

  if (!userDoc) {
    return null;
  }

  return {
    user: identity,
    userId: userDoc._id,
    userDoc,
  };
}

/**
 * Require authentication - throws if not authenticated
 */
export async function requireAuth(
  ctx: QueryCtx | MutationCtx
): Promise<AuthenticatedCtx> {
  const auth = await getAuthenticatedUser(ctx);
  if (!auth) {
    throw new Error("Unauthorized: You must be logged in");
  }
  return auth;
}

/**
 * Require the user to be a member of a chat
 */
export async function requireChatMember(
  ctx: QueryCtx | MutationCtx,
  chatId: Id<"chats">
): Promise<AuthenticatedCtx & { membership: Doc<"chat_members"> }> {
  const auth = await requireAuth(ctx);

  const membership = await ctx.db
    .query("chat_members")
    .withIndex("by_chat_user", (q) =>
      q.eq("chatId", chatId).eq("userId", auth.userId)
    )
    .first();

  if (!membership) {
    throw new Error("Forbidden: You are not a member of this chat");
  }

  return { ...auth, membership };
}

/**
 * Require the user to be an admin of a chat
 */
export async function requireChatAdmin(
  ctx: QueryCtx | MutationCtx,
  chatId: Id<"chats">
): Promise<AuthenticatedCtx & { membership: Doc<"chat_members"> }> {
  const result = await requireChatMember(ctx, chatId);

  if (result.membership.role !== "admin") {
    throw new Error("Forbidden: You must be an admin of this chat");
  }

  return result;
}

/**
 * Helper to create an authenticated mutation
 * Usage:
 *   export const myMutation = authenticatedMutation({
 *     args: { text: v.string() },
 *     handler: async (ctx, args, auth) => { ... }
 *   });
 */
export function authenticatedMutation<
  Args extends Record<string, unknown>,
  Returns,
>({
  args,
  handler,
}: {
  args: { [K in keyof Args]: any };
  handler: (
    ctx: MutationCtx,
    args: Args,
    auth: AuthenticatedCtx
  ) => Promise<Returns>;
}) {
  return mutation({
    args,
    handler: async (ctx, args: Args) => {
      const auth = await requireAuth(ctx);
      return handler(ctx, args, auth);
    },
  });
}

/**
 * Helper to create an authenticated query
 * Usage:
 *   export const myQuery = authenticatedQuery({
 *     args: {},
 *     handler: async (ctx, args, auth) => { ... }
 *   });
 */
export function authenticatedQuery<
  Args extends Record<string, unknown>,
  Returns,
>({
  args,
  handler,
}: {
  args: { [K in keyof Args]: any };
  handler: (
    ctx: QueryCtx,
    args: Args,
    auth: AuthenticatedCtx
  ) => Promise<Returns>;
}) {
  return query({
    args,
    handler: async (ctx, args: Args) => {
      const auth = await requireAuth(ctx);
      return handler(ctx, args, auth);
    },
  });
}
