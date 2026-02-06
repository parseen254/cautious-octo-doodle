import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

// Test user auth ID for identity
const TEST_AUTH_ID = "auth-keys-test-user";
const OTHER_USER_AUTH_ID = "auth-other-user";

describe("keys", () => {
  const mockDeviceId = "device-12345";
  const mockKeyBundle = {
    deviceId: mockDeviceId,
    identityKey: {
      publicKey: "mock-identity-public-key-base64",
      encryptedPrivateKey: "mock-encrypted-private-key-base64",
      nonce: "mock-nonce-base64",
      salt: "mock-salt-base64",
    },
    signedPreKey: {
      keyId: 1,
      publicKey: "mock-signed-prekey-public-base64",
      encryptedPrivateKey: "mock-signed-prekey-encrypted-private-base64",
      signature: "mock-signature-base64",
    },
    preKeys: [
      {
        keyId: 1,
        publicKey: "mock-prekey-1-public-base64",
        encryptedPrivateKey: "mock-prekey-1-private-base64",
      },
      {
        keyId: 2,
        publicKey: "mock-prekey-2-public-base64",
        encryptedPrivateKey: "mock-prekey-2-private-base64",
      },
      {
        keyId: 3,
        publicKey: "mock-prekey-3-public-base64",
        encryptedPrivateKey: "mock-prekey-3-private-base64",
      },
    ],
    isPrimary: true,
  };

  describe("registerKeys", () => {
    it("should register keys for a new device", async () => {
      const t = convexTest(schema, modules);
      
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      const result = await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      expect(result).toEqual({ success: true });

      // Verify identity key was stored
      await t.run(async (ctx) => {
        const identityKeys = await ctx.db
          .query("identity_keys")
          .collect();
        expect(identityKeys).toHaveLength(1);
        expect(identityKeys[0]?.publicKey).toBe(mockKeyBundle.identityKey.publicKey);
        expect(identityKeys[0]?.isPrimary).toBe(true);
      });

      // Verify signed pre-key was stored
      await t.run(async (ctx) => {
        const signedPreKeys = await ctx.db
          .query("signed_prekeys")
          .collect();
        expect(signedPreKeys).toHaveLength(1);
        expect(signedPreKeys[0]?.publicKey).toBe(mockKeyBundle.signedPreKey.publicKey);
      });

      // Verify one-time pre-keys were stored
      await t.run(async (ctx) => {
        const preKeys = await ctx.db
          .query("prekeys")
          .collect();
        expect(preKeys).toHaveLength(3);
        expect(preKeys.every((k) => k.used === false)).toBe(true);
      });
    });

    it("should throw error if keys already registered for device", async () => {
      const t = convexTest(schema, modules);
      
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      // First registration
      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      // Second registration should fail
      await expect(
        t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
          api.keys.registerKeys,
          mockKeyBundle
        )
      ).rejects.toThrow("Keys already registered for this device");
    });

    it("should mark user as keysInitialized", async () => {
      const t = convexTest(schema, modules);
      
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      await t.run(async (ctx) => {
        const user = await ctx.db.get(userId);
        expect(user?.keysInitialized).toBe(true);
      });
    });
  });

  describe("getKeyBundle", () => {
    it("should return public key bundle for a user", async () => {
      const t = convexTest(schema, modules);
      
      // Create the target user
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      // Create another user who will request the bundle
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: OTHER_USER_AUTH_ID,
          name: "Another User",
          email: "another@example.com",
          createdAt: Date.now(),
        });
      });

      // Register keys first
      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      // Get key bundle (as another user)
      const bundle = await t.withIdentity({ subject: OTHER_USER_AUTH_ID }).query(
        api.keys.getKeyBundle,
        { userId }
      );

      expect(bundle).not.toBeNull();
      expect(bundle?.identityKey.publicKey).toBe(mockKeyBundle.identityKey.publicKey);
      expect(bundle?.signedPreKey?.publicKey).toBe(mockKeyBundle.signedPreKey.publicKey);
      expect(bundle?.preKey?.publicKey).toBe(mockKeyBundle.preKeys[0]?.publicKey);
      
      // Should not contain private keys
      expect(bundle?.identityKey).not.toHaveProperty("encryptedPrivateKey");
      expect(bundle?.signedPreKey).not.toHaveProperty("encryptedPrivateKey");
      expect(bundle?.preKey).not.toHaveProperty("encryptedPrivateKey");
    });

    it("should return null for user without keys", async () => {
      const t = convexTest(schema, modules);
      
      // Create a user without keys
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "No Keys User",
          email: "nokeys@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      // Create requester user
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: OTHER_USER_AUTH_ID,
          name: "Requester",
          email: "requester@example.com",
          createdAt: Date.now(),
        });
      });

      const bundle = await t.withIdentity({ subject: OTHER_USER_AUTH_ID }).query(
        api.keys.getKeyBundle,
        { userId }
      );

      expect(bundle).toBeNull();
    });
  });

  describe("consumePreKey", () => {
    it("should mark a pre-key as used", async () => {
      const t = convexTest(schema, modules);
      
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      // Create consumer user
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: OTHER_USER_AUTH_ID,
          name: "Consumer",
          email: "consumer@example.com",
          createdAt: Date.now(),
        });
      });

      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      // Consume the first pre-key
      await t.withIdentity({ subject: OTHER_USER_AUTH_ID }).mutation(
        api.keys.consumePreKey,
        { userId, keyId: 1 }
      );

      // Verify it's marked as used
      await t.run(async (ctx) => {
        const preKey = await ctx.db
          .query("prekeys")
          .filter((q) => q.eq(q.field("keyId"), 1))
          .first();
        expect(preKey?.used).toBe(true);
      });
    });

    it("should not affect already consumed pre-keys", async () => {
      const t = convexTest(schema, modules);
      
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      // Create consumer user
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: OTHER_USER_AUTH_ID,
          name: "Consumer",
          email: "consumer@example.com",
          createdAt: Date.now(),
        });
      });

      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      // Consume twice
      await t.withIdentity({ subject: OTHER_USER_AUTH_ID }).mutation(
        api.keys.consumePreKey,
        { userId, keyId: 1 }
      );
      
      // Should not throw
      await t.withIdentity({ subject: OTHER_USER_AUTH_ID }).mutation(
        api.keys.consumePreKey,
        { userId, keyId: 1 }
      );

      await t.run(async (ctx) => {
        const preKey = await ctx.db
          .query("prekeys")
          .filter((q) => q.eq(q.field("keyId"), 1))
          .first();
        expect(preKey?.used).toBe(true);
      });
    });
  });

  describe("getMyKeys", () => {
    it("should return user's encrypted private keys", async () => {
      const t = convexTest(schema, modules);
      
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      const myKeys = await t.withIdentity({ subject: TEST_AUTH_ID }).query(
        api.keys.getMyKeys,
        { deviceId: mockDeviceId }
      );

      expect(myKeys).not.toBeNull();
      expect(myKeys?.identityKey.encryptedPrivateKey).toBe(
        mockKeyBundle.identityKey.encryptedPrivateKey
      );
      expect(myKeys?.identityKey.nonce).toBe(mockKeyBundle.identityKey.nonce);
      expect(myKeys?.identityKey.salt).toBe(mockKeyBundle.identityKey.salt);
      expect(myKeys?.signedPreKey?.encryptedPrivateKey).toBe(
        mockKeyBundle.signedPreKey.encryptedPrivateKey
      );
      expect(myKeys?.preKeys).toHaveLength(3);
    });

    it("should return null for unknown device", async () => {
      const t = convexTest(schema, modules);
      
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      const myKeys = await t.withIdentity({ subject: TEST_AUTH_ID }).query(
        api.keys.getMyKeys,
        { deviceId: "unknown-device" }
      );

      expect(myKeys).toBeNull();
    });
  });

  describe("hasKeys", () => {
    it("should return false for user without keys", async () => {
      const t = convexTest(schema, modules);
      
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      const hasKeys = await t.query(api.keys.hasKeys, { userId });
      expect(hasKeys).toBe(false);
    });

    it("should return true for user with keys", async () => {
      const t = convexTest(schema, modules);
      
      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      const hasKeys = await t.query(api.keys.hasKeys, { userId });
      expect(hasKeys).toBe(true);
    });
  });

  describe("replenishPreKeys", () => {
    it("should add new pre-keys", async () => {
      const t = convexTest(schema, modules);
      
      await t.run(async (ctx) => {
        return await ctx.db.insert("users", {
          authId: TEST_AUTH_ID,
          name: "Test User",
          email: "test@example.com",
          createdAt: Date.now(),
          keysInitialized: false,
        });
      });

      await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.registerKeys,
        mockKeyBundle
      );

      const newPreKeys = [
        {
          keyId: 10,
          publicKey: "new-prekey-10-public",
          encryptedPrivateKey: "new-prekey-10-private",
        },
        {
          keyId: 11,
          publicKey: "new-prekey-11-public",
          encryptedPrivateKey: "new-prekey-11-private",
        },
      ];

      const result = await t.withIdentity({ subject: TEST_AUTH_ID }).mutation(
        api.keys.replenishPreKeys,
        {
          deviceId: mockDeviceId,
          preKeys: newPreKeys,
        }
      );

      expect(result).toEqual({ success: true });

      await t.run(async (ctx) => {
        const allPreKeys = await ctx.db
          .query("prekeys")
          .collect();
        expect(allPreKeys).toHaveLength(5); // 3 original + 2 new
      });
    });
  });
});
