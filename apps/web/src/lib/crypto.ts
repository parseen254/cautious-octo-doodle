/**
 * End-to-End Encryption utilities using libsodium
 * Implements Signal-style cryptographic primitives for secure messaging
 * 
 * Key hierarchy:
 * - Identity Key: Long-term X25519 key pair, encrypted with user passphrase
 * - Signed Pre-Key: Medium-term key signed by identity key
 * - One-Time Pre-Keys: Single-use keys for session establishment
 * 
 * @see https://signal.org/docs/specifications/x3dh/
 * @see https://signal.org/docs/specifications/doubleratchet/
 */

import _sodium from "libsodium-wrappers";

// Ensure sodium is loaded before any operations
let sodiumReady: Promise<void> | null = null;

async function ensureSodiumReady(): Promise<typeof _sodium> {
  if (!sodiumReady) {
    sodiumReady = _sodium.ready;
  }
  await sodiumReady;
  return _sodium;
}

/**
 * Device ID generator - creates unique identifier for this device
 */
export function generateDeviceId(): string {
  return crypto.randomUUID();
}

/**
 * Get or create device ID from local storage
 */
export function getDeviceId(): string {
  if (typeof window === "undefined") {
    return "server";
  }
  let deviceId = localStorage.getItem("deviceId");
  if (!deviceId) {
    deviceId = generateDeviceId();
    localStorage.setItem("deviceId", deviceId);
  }
  return deviceId;
}

/**
 * Derive an encryption key from a passphrase using Argon2id
 */
export async function deriveKeyFromPassphrase(
  passphrase: string,
  salt: Uint8Array
): Promise<Uint8Array> {
  const sodium = await ensureSodiumReady();
  
  return sodium.crypto_pwhash(
    sodium.crypto_secretbox_KEYBYTES,
    passphrase,
    salt,
    sodium.crypto_pwhash_OPSLIMIT_MODERATE,
    sodium.crypto_pwhash_MEMLIMIT_MODERATE,
    sodium.crypto_pwhash_ALG_ARGON2ID13
  );
}

/**
 * Generate a random salt for key derivation
 */
export async function generateSalt(): Promise<Uint8Array> {
  const sodium = await ensureSodiumReady();
  return sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
}

/**
 * Generate X25519 key pair for identity or pre-keys
 */
export async function generateKeyPair(): Promise<{
  publicKey: Uint8Array;
  privateKey: Uint8Array;
}> {
  const sodium = await ensureSodiumReady();
  const keyPair = sodium.crypto_box_keypair();
  return {
    publicKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
  };
}

/**
 * Encrypt a private key with a derived key
 */
export async function encryptPrivateKey(
  privateKey: Uint8Array,
  encryptionKey: Uint8Array
): Promise<{ encrypted: Uint8Array; nonce: Uint8Array }> {
  const sodium = await ensureSodiumReady();
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  const encrypted = sodium.crypto_secretbox_easy(privateKey, nonce, encryptionKey);
  return { encrypted, nonce };
}

/**
 * Decrypt a private key with a derived key
 */
export async function decryptPrivateKey(
  encrypted: Uint8Array,
  nonce: Uint8Array,
  encryptionKey: Uint8Array
): Promise<Uint8Array> {
  const sodium = await ensureSodiumReady();
  return sodium.crypto_secretbox_open_easy(encrypted, nonce, encryptionKey);
}

/**
 * Sign data with an Ed25519 private key (converted from X25519)
 */
export async function signData(
  data: Uint8Array,
  privateKey: Uint8Array
): Promise<Uint8Array> {
  const sodium = await ensureSodiumReady();
  // Convert X25519 private key to Ed25519 for signing
  const signKeyPair = sodium.crypto_sign_seed_keypair(privateKey.slice(0, 32));
  return sodium.crypto_sign_detached(data, signKeyPair.privateKey);
}

/**
 * Verify a signature with an Ed25519 public key (converted from X25519)
 */
export async function verifySignature(
  data: Uint8Array,
  signature: Uint8Array,
  publicKey: Uint8Array
): Promise<boolean> {
  const sodium = await ensureSodiumReady();
  try {
    // Convert X25519 public key to Ed25519 for verification
    const edPublicKey = sodium.crypto_sign_ed25519_pk_to_curve25519(publicKey);
    return sodium.crypto_sign_verify_detached(signature, data, edPublicKey);
  } catch {
    return false;
  }
}

/**
 * Perform X25519 Diffie-Hellman key exchange
 */
export async function performDH(
  privateKey: Uint8Array,
  publicKey: Uint8Array
): Promise<Uint8Array> {
  const sodium = await ensureSodiumReady();
  return sodium.crypto_scalarmult(privateKey, publicKey);
}

/**
 * HKDF-like key derivation for session keys
 */
export async function deriveSessionKey(
  sharedSecret: Uint8Array,
  info: string
): Promise<Uint8Array> {
  const sodium = await ensureSodiumReady();
  // Use BLAKE2b for key derivation (similar to HKDF-Expand)
  const infoBytes = sodium.from_string(info);
  const combined = new Uint8Array(sharedSecret.length + infoBytes.length);
  combined.set(sharedSecret);
  combined.set(infoBytes, sharedSecret.length);
  // crypto_generichash takes: hash_length, message, key (optional)
  return sodium.crypto_generichash(sodium.crypto_secretbox_KEYBYTES, combined, null);
}

/**
 * Encrypt a message with a session key
 */
export async function encryptMessage(
  plaintext: string,
  sessionKey: Uint8Array
): Promise<{ ciphertext: Uint8Array; nonce: Uint8Array }> {
  const sodium = await ensureSodiumReady();
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  const plaintextBytes = sodium.from_string(plaintext);
  const ciphertext = sodium.crypto_secretbox_easy(plaintextBytes, nonce, sessionKey);
  return { ciphertext, nonce };
}

/**
 * Decrypt a message with a session key
 */
export async function decryptMessage(
  ciphertext: Uint8Array,
  nonce: Uint8Array,
  sessionKey: Uint8Array
): Promise<string> {
  const sodium = await ensureSodiumReady();
  const plaintext = sodium.crypto_secretbox_open_easy(ciphertext, nonce, sessionKey);
  return sodium.to_string(plaintext);
}

/**
 * Convert Uint8Array to base64 string for storage
 */
export async function toBase64(data: Uint8Array): Promise<string> {
  const sodium = await ensureSodiumReady();
  return sodium.to_base64(data, sodium.base64_variants.ORIGINAL);
}

/**
 * Convert base64 string to Uint8Array
 */
export async function fromBase64(base64: string): Promise<Uint8Array> {
  const sodium = await ensureSodiumReady();
  return sodium.from_base64(base64, sodium.base64_variants.ORIGINAL);
}

/**
 * Generate identity key bundle for a new device
 * Encrypts private keys with the user's passphrase
 */
export async function generateIdentityKeyBundle(passphrase: string): Promise<{
  identityKey: {
    publicKey: string;
    encryptedPrivateKey: string;
    nonce: string;
    salt: string;
  };
  signedPreKey: {
    keyId: number;
    publicKey: string;
    encryptedPrivateKey: string;
    signature: string;
  };
  preKeys: Array<{
    keyId: number;
    publicKey: string;
    encryptedPrivateKey: string;
  }>;
}> {
  // Generate identity key
  const identityKeyPair = await generateKeyPair();
  const salt = await generateSalt();
  const encryptionKey = await deriveKeyFromPassphrase(passphrase, salt);
  const { encrypted: encryptedIdentityPrivate, nonce: identityNonce } = 
    await encryptPrivateKey(identityKeyPair.privateKey, encryptionKey);

  // Generate signed pre-key
  const signedPreKeyPair = await generateKeyPair();
  const signedPreKeySignature = await signData(
    signedPreKeyPair.publicKey,
    identityKeyPair.privateKey
  );
  const { encrypted: encryptedSignedPreKeyPrivate } = 
    await encryptPrivateKey(signedPreKeyPair.privateKey, encryptionKey);

  // Generate one-time pre-keys (100 keys)
  const preKeys = await Promise.all(
    Array.from({ length: 100 }, async (_, i) => {
      const keyPair = await generateKeyPair();
      const { encrypted } = await encryptPrivateKey(keyPair.privateKey, encryptionKey);
      return {
        keyId: i + 1,
        publicKey: await toBase64(keyPair.publicKey),
        encryptedPrivateKey: await toBase64(encrypted),
      };
    })
  );

  return {
    identityKey: {
      publicKey: await toBase64(identityKeyPair.publicKey),
      encryptedPrivateKey: await toBase64(encryptedIdentityPrivate),
      nonce: await toBase64(identityNonce),
      salt: await toBase64(salt),
    },
    signedPreKey: {
      keyId: 1,
      publicKey: await toBase64(signedPreKeyPair.publicKey),
      encryptedPrivateKey: await toBase64(encryptedSignedPreKeyPrivate),
      signature: await toBase64(signedPreKeySignature),
    },
    preKeys,
  };
}

/**
 * Format a public key fingerprint for verification display
 * Shows first 8 bytes as hex pairs (similar to Signal safety numbers)
 */
export async function formatKeyFingerprint(publicKeyBase64: string): Promise<string> {
  const publicKey = await fromBase64(publicKeyBase64);
  const sodium = await ensureSodiumReady();
  // crypto_generichash takes: hash_length, message, key (optional)
  const hash = sodium.crypto_generichash(8, publicKey, null);
  return Array.from(hash as Uint8Array)
    .map((b: number) => b.toString(16).padStart(2, "0").toUpperCase())
    .join(" ");
}

/**
 * Compare two public keys for identity verification
 */
export async function compareFingerprints(
  key1Base64: string,
  key2Base64: string
): Promise<boolean> {
  const fp1 = await formatKeyFingerprint(key1Base64);
  const fp2 = await formatKeyFingerprint(key2Base64);
  return fp1 === fp2;
}
