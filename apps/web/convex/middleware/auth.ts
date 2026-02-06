import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import type { ObjectType, PropertyValidators } from "convex/values";

/**
 * Context with authenticated user
 */
export type AuthenticatedCtx = {
  authId: string;
  userId: Id<"users">;
  userDoc: Doc<"users">;
};

/**
 * Get the current user's identity and database record
 * Uses ctx.auth.getUserIdentity() which works with:
 * - Tests: withIdentity({ subject: "auth-id" })
 * - Production: Better Auth's Convex plugin sets identity.subject from session
 * Returns null if not authenticated
 */
export async function getAuthenticatedUser(
  ctx: QueryCtx | MutationCtx
): Promise<AuthenticatedCtx | null> {
  // Use standard Convex identity (works with both tests and production)
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }

  // identity.subject is the Better Auth user ID (set by the Convex plugin)
  const authId = identity.subject;

  // Find user in database by auth ID
  const userDoc = await ctx.db
    .query("users")
    .withIndex("by_authId", (q) => q.eq("authId", authId))
    .unique();

  if (!userDoc) {
    return null;
  }

  return {
    authId,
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
export function authenticatedMutation<ArgsValidator extends PropertyValidators, Returns>({
  args,
  handler,
}: {
  args: ArgsValidator;
  handler: (
    ctx: MutationCtx,
    args: ObjectType<ArgsValidator>,
    auth: AuthenticatedCtx
  ) => Promise<Returns>;
}) {
  return mutation({
    args,
    handler: async (ctx, args) => {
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
export function authenticatedQuery<ArgsValidator extends PropertyValidators, Returns>({
  args,
  handler,
}: {
  args: ArgsValidator;
  handler: (
    ctx: QueryCtx,
    args: ObjectType<ArgsValidator>,
    auth: AuthenticatedCtx
  ) => Promise<Returns>;
}) {
  return query({
    args,
    handler: async (ctx, args) => {
      const auth = await requireAuth(ctx);
      return handler(ctx, args, auth);
    },
  });
}
