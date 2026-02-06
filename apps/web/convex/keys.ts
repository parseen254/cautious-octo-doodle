import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { authenticatedMutation, authenticatedQuery } from "./middleware/auth";

/**
 * Register identity keys for a device
 */
export const registerKeys = authenticatedMutation({
  args: {
    deviceId: v.string(),
    identityKey: v.object({
      publicKey: v.string(),
      encryptedPrivateKey: v.string(),
      nonce: v.string(),
      salt: v.string(),
    }),
    signedPreKey: v.object({
      keyId: v.number(),
      publicKey: v.string(),
      encryptedPrivateKey: v.string(),
      signature: v.string(),
    }),
    preKeys: v.array(v.object({
      keyId: v.number(),
      publicKey: v.string(),
      encryptedPrivateKey: v.string(),
    })),
    isPrimary: v.optional(v.boolean()),
  },
  handler: async (ctx, args, auth) => {
    const now = Date.now();

    // Check if identity key already exists for this device
    const existing = await ctx.db
      .query("identity_keys")
      .withIndex("by_user_device", (q) =>
        q.eq("userId", auth.userId).eq("deviceId", args.deviceId)
      )
      .first();

    if (existing) {
      throw new Error("Keys already registered for this device");
    }

    // Store identity key
    await ctx.db.insert("identity_keys", {
      userId: auth.userId,
      deviceId: args.deviceId,
      publicKey: args.identityKey.publicKey,
      encryptedPrivateKey: args.identityKey.encryptedPrivateKey,
      nonce: args.identityKey.nonce,
      salt: args.identityKey.salt,
      createdAt: now,
      isPrimary: args.isPrimary ?? false,
    });

    // Store signed pre-key
    await ctx.db.insert("signed_prekeys", {
      userId: auth.userId,
      deviceId: args.deviceId,
      keyId: args.signedPreKey.keyId,
      publicKey: args.signedPreKey.publicKey,
      encryptedPrivateKey: args.signedPreKey.encryptedPrivateKey,
      signature: args.signedPreKey.signature,
      createdAt: now,
      expiresAt: now + 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    // Store one-time pre-keys
    for (const preKey of args.preKeys) {
      await ctx.db.insert("prekeys", {
        userId: auth.userId,
        deviceId: args.deviceId,
        keyId: preKey.keyId,
        publicKey: preKey.publicKey,
        encryptedPrivateKey: preKey.encryptedPrivateKey,
        used: false,
        createdAt: now,
      });
    }

    // Mark user as keys initialized
    await ctx.db.patch(auth.userId, {
      keysInitialized: true,
    });

    return { success: true };
  },
});

/**
 * Get a user's public key bundle for session establishment
 */
export const getKeyBundle = authenticatedQuery({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args, _auth) => {
    // Get user's identity key (primary device)
    const identityKey = await ctx.db
      .query("identity_keys")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isPrimary"), true))
      .first();

    if (!identityKey) {
      // Fallback to any identity key
      const anyKey = await ctx.db
        .query("identity_keys")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .first();
      
      if (!anyKey) {
        return null;
      }
    }

    const key = identityKey ?? await ctx.db
      .query("identity_keys")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (!key) return null;

    // Get signed pre-key
    const signedPreKey = await ctx.db
      .query("signed_prekeys")
      .withIndex("by_user_device", (q) =>
        q.eq("userId", args.userId).eq("deviceId", key.deviceId)
      )
      .first();

    // Get an unused one-time pre-key
    const preKey = await ctx.db
      .query("prekeys")
      .withIndex("by_user_available", (q) =>
        q.eq("userId", args.userId).eq("used", false)
      )
      .first();

    return {
      identityKey: {
        publicKey: key.publicKey,
        deviceId: key.deviceId,
      },
      signedPreKey: signedPreKey ? {
        keyId: signedPreKey.keyId,
        publicKey: signedPreKey.publicKey,
        signature: signedPreKey.signature,
      } : null,
      preKey: preKey ? {
        keyId: preKey.keyId,
        publicKey: preKey.publicKey,
      } : null,
    };
  },
});

/**
 * Mark a pre-key as used
 */
export const consumePreKey = authenticatedMutation({
  args: {
    userId: v.id("users"),
    keyId: v.number(),
  },
  handler: async (ctx, args, _auth) => {
    const preKey = await ctx.db
      .query("prekeys")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("keyId"), args.keyId))
      .first();

    if (preKey && !preKey.used) {
      await ctx.db.patch(preKey._id, { used: true });
    }
  },
});

/**
 * Get the current user's encrypted private keys for decryption
 */
export const getMyKeys = authenticatedQuery({
  args: {
    deviceId: v.string(),
  },
  handler: async (ctx, args, auth) => {
    const identityKey = await ctx.db
      .query("identity_keys")
      .withIndex("by_user_device", (q) =>
        q.eq("userId", auth.userId).eq("deviceId", args.deviceId)
      )
      .first();

    if (!identityKey) {
      return null;
    }

    const signedPreKey = await ctx.db
      .query("signed_prekeys")
      .withIndex("by_user_device", (q) =>
        q.eq("userId", auth.userId).eq("deviceId", args.deviceId)
      )
      .first();

    const preKeys = await ctx.db
      .query("prekeys")
      .withIndex("by_user_device", (q) =>
        q.eq("userId", auth.userId).eq("deviceId", args.deviceId)
      )
      .collect();

    return {
      identityKey: {
        publicKey: identityKey.publicKey,
        encryptedPrivateKey: identityKey.encryptedPrivateKey,
        nonce: identityKey.nonce,
        salt: identityKey.salt,
      },
      signedPreKey: signedPreKey ? {
        keyId: signedPreKey.keyId,
        publicKey: signedPreKey.publicKey,
        encryptedPrivateKey: signedPreKey.encryptedPrivateKey,
      } : null,
      preKeys: preKeys.map((k) => ({
        keyId: k.keyId,
        publicKey: k.publicKey,
        encryptedPrivateKey: k.encryptedPrivateKey,
        used: k.used,
      })),
    };
  },
});

/**
 * Check if a user has initialized their encryption keys
 */
export const hasKeys = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    return user?.keysInitialized ?? false;
  },
});

/**
 * Replenish one-time pre-keys
 */
export const replenishPreKeys = authenticatedMutation({
  args: {
    deviceId: v.string(),
    preKeys: v.array(v.object({
      keyId: v.number(),
      publicKey: v.string(),
      encryptedPrivateKey: v.string(),
    })),
  },
  handler: async (ctx, args, auth) => {
    const now = Date.now();

    for (const preKey of args.preKeys) {
      await ctx.db.insert("prekeys", {
        userId: auth.userId,
        deviceId: args.deviceId,
        keyId: preKey.keyId,
        publicKey: preKey.publicKey,
        encryptedPrivateKey: preKey.encryptedPrivateKey,
        used: false,
        createdAt: now,
      });
    }

    return { success: true };
  },
});
