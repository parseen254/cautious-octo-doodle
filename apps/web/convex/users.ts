import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { authenticatedQuery, requireAuth } from "./middleware/auth";

/**
 * Get the current user's profile
 */
export const me = authenticatedQuery({
  args: {},
  handler: async (ctx, _args, auth) => {
    return auth.userDoc;
  },
});

/**
 * Get a user by ID
 */
export const get = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      return null;
    }
    // Return public info only
    return {
      _id: user._id,
      name: user.name,
      image: user.image,
    };
  },
});

/**
 * Search users by name or email
 */
export const search = authenticatedQuery({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args, auth) => {
    const limit = args.limit ?? 10;
    const searchLower = args.query.toLowerCase();

    // Simple search - in production, use a search index
    const allUsers = await ctx.db.query("users").collect();

    const matches = allUsers
      .filter((user) => {
        if (user._id === auth.userId) return false; // Exclude self
        const nameMatch = user.name.toLowerCase().includes(searchLower);
        const emailMatch = user.email.toLowerCase().includes(searchLower);
        return nameMatch || emailMatch;
      })
      .slice(0, limit)
      .map((user) => ({
        _id: user._id,
        name: user.name,
        email: user.email,
        image: user.image,
      }));

    return matches;
  },
});

/**
 * Update user profile
 */
export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const auth = await requireAuth(ctx);

    const updates: Record<string, unknown> = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.image !== undefined) updates.image = args.image;

    if (Object.keys(updates).length > 0) {
      await ctx.db.patch(auth.userId, updates);
    }

    return auth.userId;
  },
});

/**
 * Create or update user from auth
 * Called after successful authentication
 */
export const upsertFromAuth = mutation({
  args: {
    authId: v.string(),
    email: v.string(),
    name: v.string(),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if user exists
    const existing = await ctx.db
      .query("users")
      .withIndex("by_authId", (q) => q.eq("authId", args.authId))
      .first();

    if (existing) {
      // Update existing user
      await ctx.db.patch(existing._id, {
        email: args.email,
        name: args.name,
        image: args.image,
      });
      return existing._id;
    }

    // Create new user
    return await ctx.db.insert("users", {
      authId: args.authId,
      email: args.email,
      name: args.name,
      image: args.image,
      createdAt: Date.now(),
    });
  },
});
