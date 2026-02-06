import { betterAuth } from "better-auth/minimal";
import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
// import { twoFactor } from "better-auth/plugins"; // Uncomment when ready for 2FA
import type { DataModel } from "./_generated/dataModel";
import authConfig from "./auth.config";
import { components } from "./_generated/api";

const siteUrl = process.env.SITE_URL || process.env.VITE_SITE_URL || "http://localhost:3000";

/**
 * Better Auth component client with user sync triggers
 * This follows the docs-recommended "Track component user id in app table" pattern
 */
export const authComponent = createClient<DataModel>(components.betterAuth, {
  triggers: {
    user: {
      /**
       * Auto-create app user when Better Auth user signs up
       */
      onCreate: async (ctx, authUser) => {
        await ctx.db.insert("users", {
          authId: authUser._id,
          email: authUser.email,
          name: authUser.name ?? authUser.email.split("@")[0],
          createdAt: Date.now(),
          keysInitialized: false,
        });
      },
      /**
       * Sync email/name changes from Better Auth to app user
       */
      onUpdate: async (ctx, authUser, prevAuthUser) => {
        if (authUser.email !== prevAuthUser.email || authUser.name !== prevAuthUser.name) {
          const user = await ctx.db
            .query("users")
            .withIndex("by_authId", (q) => q.eq("authId", authUser._id))
            .unique();
          if (user) {
            await ctx.db.patch(user._id, {
              email: authUser.email,
              ...(authUser.name && { name: authUser.name }),
            });
          }
        }
      },
      /**
       * Cleanup all user data when Better Auth user is deleted
       * Removes: user profile, chat memberships, messages, E2EE keys, sessions
       */
      onDelete: async (ctx, authUser) => {
        const user = await ctx.db
          .query("users")
          .withIndex("by_authId", (q) => q.eq("authId", authUser._id))
          .unique();
        if (user) {
          // Delete chat memberships
          const memberships = await ctx.db
            .query("chat_members")
            .withIndex("by_user", (q) => q.eq("userId", user._id))
            .collect();
          for (const membership of memberships) {
            await ctx.db.delete(membership._id);
          }

          // Soft-delete user's messages (mark as deleted, remove content)
          const messages = await ctx.db
            .query("messages")
            .withIndex("by_sender", (q) => q.eq("senderId", user._id))
            .collect();
          for (const message of messages) {
            await ctx.db.patch(message._id, {
              deleted: true,
              content: undefined,
              encryptedContent: undefined,
              storageId: undefined,
            });
          }

          // Delete identity keys
          const identityKeys = await ctx.db
            .query("identity_keys")
            .withIndex("by_user", (q) => q.eq("userId", user._id))
            .collect();
          for (const key of identityKeys) {
            await ctx.db.delete(key._id);
          }

          // Delete pre-keys
          const prekeys = await ctx.db
            .query("prekeys")
            .withIndex("by_user", (q) => q.eq("userId", user._id))
            .collect();
          for (const key of prekeys) {
            await ctx.db.delete(key._id);
          }

          // Delete signed pre-keys
          const signedPrekeys = await ctx.db
            .query("signed_prekeys")
            .withIndex("by_user", (q) => q.eq("userId", user._id))
            .collect();
          for (const key of signedPrekeys) {
            await ctx.db.delete(key._id);
          }

          // Delete E2EE sessions
          const sessions = await ctx.db
            .query("sessions")
            .withIndex("by_local_user", (q) => q.eq("localUserId", user._id))
            .collect();
          for (const session of sessions) {
            await ctx.db.delete(session._id);
          }

          // Finally delete user profile
          await ctx.db.delete(user._id);
        }
      },
    },
  },
});

/**
 * Create a Better Auth instance with the given context
 * This is called for each request to handle authentication
 */
export const createAuth = (ctx: GenericCtx<DataModel>) => {
  return betterAuth({
    baseURL: siteUrl,
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // 1 day
    },
    user: {
      deleteUser: {
        enabled: true,
      },
    },
    plugins: [
      convex({ authConfig }),
      // twoFactor(), // Uncomment when ready for 2FA
    ],
  });
};

export type Auth = ReturnType<typeof createAuth>;
