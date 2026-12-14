// ATC-07: AES-256-GCM encryption unit tests and vault HTTP/DB integration tests.
import { randomBytes, randomUUID } from "node:crypto";
import {
  CreateCredentialResponseSchema,
  DeleteCredentialResponseSchema,
  ListCredentialsResponseSchema,
} from "@autobiz/schemas";
import { inArray } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../../../app";
import { env } from "../../../config/env";
import { db, queryClient } from "../../../db/client";
import { users, workspaces } from "../../../db/schema/index";
import { decryptSecret, encryptSecret, extractSecretLast4 } from "../../../lib/crypto";
import { vaultService } from "../service";

const TEST_KEY_BASE64 = randomBytes(32).toString("base64");
const OTHER_KEY_BASE64 = randomBytes(32).toString("base64");

function flipFirstByteBase64(b64: string): string {
  const buf = Buffer.from(b64, "base64");
  buf[0] = (buf[0] ?? 0) ^ 0xff;
  return buf.toString("base64");
}

function extractCookies(header: string | string[] | undefined): string[] {
  if (Array.isArray(header)) {
    return header;
  }
  if (typeof header === "string") {
    return [header];
  }
  return [];
}

describe("ATC-07: AES-256-GCM vault crypto primitives", () => {
  it("encrypts and decrypts secrets in a lossless round trip", () => {
    const plaintext = "sk-live-autobiz-secret-9876543210-utf8-\u2713";
    const encrypted = encryptSecret(plaintext, TEST_KEY_BASE64);

    expect(encrypted.ciphertext).not.toContain(plaintext);
    expect(Buffer.from(encrypted.iv, "base64").length).toBe(12);
    expect(Buffer.from(encrypted.authTag, "base64").length).toBe(16);

    const decrypted = decryptSecret(encrypted, TEST_KEY_BASE64);
    expect(decrypted).toBe(plaintext);
    expect(extractSecretLast4(plaintext)).toBe("f8-\u2713");
  });

  it("generates a unique random 12-byte IV on every encrypt call", () => {
    const plaintext = "sk-identical-secret-value-1234";
    const first = encryptSecret(plaintext, TEST_KEY_BASE64);
    const second = encryptSecret(plaintext, TEST_KEY_BASE64);

    expect(first.iv).not.toBe(second.iv);
    expect(first.ciphertext).not.toBe(second.ciphertext);
    expect(decryptSecret(first, TEST_KEY_BASE64)).toBe(plaintext);
    expect(decryptSecret(second, TEST_KEY_BASE64)).toBe(plaintext);
  });

  it("rejects tampered ciphertext, auth tag, IV, or wrong key", () => {
    const encrypted = encryptSecret("sk-tamper-check-secret-5555", TEST_KEY_BASE64);

    expect(() =>
      decryptSecret(
        { ...encrypted, ciphertext: flipFirstByteBase64(encrypted.ciphertext) },
        TEST_KEY_BASE64,
      ),
    ).toThrow(/Failed to decrypt/);

    expect(() =>
      decryptSecret(
        { ...encrypted, authTag: flipFirstByteBase64(encrypted.authTag) },
        TEST_KEY_BASE64,
      ),
    ).toThrow(/Failed to decrypt/);

    expect(() =>
      decryptSecret({ ...encrypted, iv: flipFirstByteBase64(encrypted.iv) }, TEST_KEY_BASE64),
    ).toThrow(/Failed to decrypt/);

    expect(() => decryptSecret(encrypted, OTHER_KEY_BASE64)).toThrow(/Failed to decrypt/);
  });

  it("rejects keys that do not decode to 32 bytes", () => {
    const shortKey = randomBytes(16).toString("base64");
    expect(() => encryptSecret("secret-value", shortKey)).toThrow(/32 bytes/);
  });
});

const hasDatabaseAndKey = Boolean(env.DATABASE_URL && env.VAULT_ENCRYPTION_KEY);
const describeWithDb = hasDatabaseAndKey ? describe : describe.skip;

describeWithDb(
  "ATC-07: Vault HTTP API never exposes plaintext and supports server-side decrypt",
  () => {
    const app = createApp();
    const ownerEmail = `vault-owner-${randomUUID()}@autobiz.local`;
    const createdUserIds: string[] = [];
    const createdWorkspaceIds: string[] = [];

    afterAll(async () => {
      if (createdWorkspaceIds.length > 0) {
        await db.delete(workspaces).where(inArray(workspaces.id, createdWorkspaceIds));
      }
      if (createdUserIds.length > 0) {
        await db.delete(users).where(inArray(users.id, createdUserIds));
      }
      await queryClient.end({ timeout: 5 });
    }, 60_000);

    it("stores encrypted credentials, returns only last4, decrypts server-side, and deletes cleanly", async () => {
      const signUpRes = await request(app).post("/api/auth/sign-up/email").send({
        name: "Vault Owner",
        email: ownerEmail,
        password: "VaultPassword123!",
        termsAccepted: true,
      });
      expect(signUpRes.status).toBe(200);
      createdUserIds.push(signUpRes.body.user.id);
      const cookies = extractCookies(signUpRes.headers["set-cookie"]);

      const meRes = await request(app).get("/api/me").set("Cookie", cookies);
      expect(meRes.status).toBe(200);
      const workspaceId = meRes.body.activeWorkspaceId as string;
      createdWorkspaceIds.push(workspaceId);

      const secretValue = "sk-openrouter-super-secret-value-7890";
      const createRes = await request(app)
        .post(`/api/workspaces/${workspaceId}/credentials`)
        .set("Cookie", cookies)
        .send({
          provider: "openrouter",
          label: "Primary Key",
          secret: secretValue,
        });

      expect(createRes.status).toBe(201);
      expect(CreateCredentialResponseSchema.safeParse(createRes.body).success).toBe(true);
      expect(createRes.body.credential.last4).toBe("7890");
      expect(JSON.stringify(createRes.body)).not.toContain(secretValue);
      expect(createRes.body.credential).not.toHaveProperty("ciphertext");
      expect(createRes.body.credential).not.toHaveProperty("iv");
      expect(createRes.body.credential).not.toHaveProperty("authTag");

      const credentialId = createRes.body.credential.id as string;

      const listRes = await request(app)
        .get(`/api/workspaces/${workspaceId}/credentials`)
        .set("Cookie", cookies);

      expect(listRes.status).toBe(200);
      expect(ListCredentialsResponseSchema.safeParse(listRes.body).success).toBe(true);
      expect(listRes.body.credentials).toHaveLength(1);
      expect(listRes.body.credentials[0].last4).toBe("7890");
      expect(JSON.stringify(listRes.body)).not.toContain(secretValue);

      const decrypted = await vaultService.decrypt(credentialId);
      expect(decrypted).toBe(secretValue);

      const deleteRes = await request(app)
        .delete(`/api/workspaces/${workspaceId}/credentials/${credentialId}`)
        .set("Cookie", cookies);

      expect(deleteRes.status).toBe(200);
      expect(DeleteCredentialResponseSchema.safeParse(deleteRes.body).success).toBe(true);
      expect(deleteRes.body).toEqual({ deleted: true, credentialId });

      await expect(vaultService.decrypt(credentialId)).rejects.toThrow(/not found/i);

      const auditRes = await request(app)
        .get(`/api/workspaces/${workspaceId}/audit-logs`)
        .set("Cookie", cookies);
      expect(auditRes.status).toBe(200);
      const actions = auditRes.body.logs.map((l: { action: string }) => l.action);
      expect(actions).toContain("credential.created");
      expect(actions).toContain("credential.deleted");
      expect(JSON.stringify(auditRes.body)).not.toContain(secretValue);
    }, 90_000);
  },
);
