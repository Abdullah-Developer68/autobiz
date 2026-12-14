// Persistence layer for encrypted workspace API credentials.
import type { ApiCredential } from "@autobiz/types";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { apiCredentials } from "../../db/schema/index";

type InsertCredentialInput = {
  workspaceId: string;
  provider: string;
  label: string;
  ciphertext: string;
  iv: string;
  authTag: string;
  last4: string;
  createdBy: string;
};

type EncryptedCredentialRow = {
  id: string;
  workspaceId: string;
  provider: string;
  label: string;
  ciphertext: string;
  iv: string;
  authTag: string;
  last4: string;
};

type PublicCredentialRow = {
  id: string;
  workspaceId: string;
  provider: string;
  label: string;
  last4: string;
  createdBy: string | null;
  createdAt: Date;
};

function toApiCredential(row: PublicCredentialRow): ApiCredential {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    provider: row.provider,
    label: row.label,
    last4: row.last4,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
  };
}

export const vaultRepository = {
  // Never select ciphertext, iv, or authTag when listing credentials for API responses.
  async listByWorkspace(workspaceId: string): Promise<ApiCredential[]> {
    const rows = await db
      .select({
        id: apiCredentials.id,
        workspaceId: apiCredentials.workspaceId,
        provider: apiCredentials.provider,
        label: apiCredentials.label,
        last4: apiCredentials.last4,
        createdBy: apiCredentials.createdBy,
        createdAt: apiCredentials.createdAt,
      })
      .from(apiCredentials)
      .where(eq(apiCredentials.workspaceId, workspaceId))
      .orderBy(desc(apiCredentials.createdAt));

    return rows.map(toApiCredential);
  },

  async create(input: InsertCredentialInput): Promise<ApiCredential> {
    const [row] = await db
      .insert(apiCredentials)
      .values({
        workspaceId: input.workspaceId,
        provider: input.provider,
        label: input.label,
        ciphertext: input.ciphertext,
        iv: input.iv,
        authTag: input.authTag,
        last4: input.last4,
        createdBy: input.createdBy,
      })
      .returning({
        id: apiCredentials.id,
        workspaceId: apiCredentials.workspaceId,
        provider: apiCredentials.provider,
        label: apiCredentials.label,
        last4: apiCredentials.last4,
        createdBy: apiCredentials.createdBy,
        createdAt: apiCredentials.createdAt,
      });

    if (!row) {
      throw new Error("Failed to insert API credential");
    }

    return toApiCredential(row);
  },

  async findEncryptedById(credentialId: string): Promise<EncryptedCredentialRow | null> {
    const [row] = await db
      .select({
        id: apiCredentials.id,
        workspaceId: apiCredentials.workspaceId,
        provider: apiCredentials.provider,
        label: apiCredentials.label,
        ciphertext: apiCredentials.ciphertext,
        iv: apiCredentials.iv,
        authTag: apiCredentials.authTag,
        last4: apiCredentials.last4,
      })
      .from(apiCredentials)
      .where(eq(apiCredentials.id, credentialId))
      .limit(1);

    return row ?? null;
  },

  async deleteById(
    workspaceId: string,
    credentialId: string,
  ): Promise<{ id: string; provider: string; label: string } | null> {
    const [deleted] = await db
      .delete(apiCredentials)
      .where(and(eq(apiCredentials.workspaceId, workspaceId), eq(apiCredentials.id, credentialId)))
      .returning({
        id: apiCredentials.id,
        provider: apiCredentials.provider,
        label: apiCredentials.label,
      });

    return deleted ?? null;
  },
};
