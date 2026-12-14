// Encrypted API-key vault service (AES-256-GCM; responses expose only last4).
import type {
  CreateCredentialBody,
  CreateCredentialResponse,
  DeleteCredentialResponse,
  ListCredentialsResponse,
} from "@autobiz/types";
import { decryptSecret, encryptSecret, extractSecretLast4 } from "../../lib/crypto";
import { AppError } from "../../middleware/errors";
import { auditService } from "../audit/service";
import { vaultRepository } from "./repository";

export const vaultService = {
  async list(workspaceId: string): Promise<ListCredentialsResponse> {
    const credentials = await vaultRepository.listByWorkspace(workspaceId);
    return { credentials };
  },

  async create(
    workspaceId: string,
    actorId: string,
    body: CreateCredentialBody,
  ): Promise<CreateCredentialResponse> {
    const encrypted = encryptSecret(body.secret);
    const last4 = extractSecretLast4(body.secret);

    const credential = await vaultRepository.create({
      workspaceId,
      provider: body.provider.trim(),
      label: body.label.trim(),
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      last4,
      createdBy: actorId,
    });

    await auditService.record({
      workspaceId,
      actorId,
      action: "credential.created",
      targetType: "api_credential",
      targetId: credential.id,
      metadata: {
        provider: credential.provider,
        label: credential.label,
        last4: credential.last4,
      },
    });

    return { credential };
  },

  async remove(
    workspaceId: string,
    actorId: string,
    credentialId: string,
  ): Promise<DeleteCredentialResponse> {
    const deleted = await vaultRepository.deleteById(workspaceId, credentialId);
    if (!deleted) {
      throw new AppError(404, "NOT_FOUND", "API credential not found");
    }

    await auditService.record({
      workspaceId,
      actorId,
      action: "credential.deleted",
      targetType: "api_credential",
      targetId: deleted.id,
      metadata: {
        provider: deleted.provider,
        label: deleted.label,
      },
    });

    return {
      deleted: true,
      credentialId: deleted.id,
    };
  },

  // Server-side decryption for internal platform modules (never exposed via HTTP).
  async decrypt(credentialId: string): Promise<string> {
    const row = await vaultRepository.findEncryptedById(credentialId);
    if (!row) {
      throw new AppError(404, "NOT_FOUND", "API credential not found");
    }

    return decryptSecret({
      ciphertext: row.ciphertext,
      iv: row.iv,
      authTag: row.authTag,
    });
  },
};
