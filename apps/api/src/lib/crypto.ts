// AES-256-GCM encryption helpers for the workspace API-key vault.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "../config/env";
import { AppError } from "../middleware/errors";

const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH_BYTES = 32;
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

export type EncryptedSecret = {
  ciphertext: string;
  iv: string;
  authTag: string;
};

// Decode and validate the 32-byte base64 encryption key.
export function resolveVaultKey(base64Key?: string): Buffer {
  const raw = base64Key ?? env.VAULT_ENCRYPTION_KEY;
  if (!raw) {
    throw new AppError(500, "VAULT_CONFIG_ERROR", "VAULT_ENCRYPTION_KEY is not configured");
  }

  const key = Buffer.from(raw, "base64");
  if (key.length !== KEY_LENGTH_BYTES) {
    throw new AppError(
      500,
      "VAULT_CONFIG_ERROR",
      "VAULT_ENCRYPTION_KEY must decode to exactly 32 bytes",
    );
  }

  return key;
}

export function encryptSecret(plaintext: string, base64Key?: string): EncryptedSecret {
  const key = resolveVaultKey(base64Key);
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
  };
}

export function decryptSecret(payload: EncryptedSecret, base64Key?: string): string {
  const key = resolveVaultKey(base64Key);
  const iv = Buffer.from(payload.iv, "base64");
  const authTag = Buffer.from(payload.authTag, "base64");
  const ciphertext = Buffer.from(payload.ciphertext, "base64");

  if (iv.length !== IV_LENGTH_BYTES) {
    throw new AppError(500, "VAULT_DECRYPT_ERROR", "Invalid vault IV length");
  }

  if (authTag.length !== AUTH_TAG_LENGTH_BYTES) {
    throw new AppError(500, "VAULT_DECRYPT_ERROR", "Invalid vault authentication tag length");
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  try {
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    throw new AppError(500, "VAULT_DECRYPT_ERROR", "Failed to decrypt credential payload");
  }
}

export function extractSecretLast4(secret: string): string {
  return secret.slice(-4);
}
