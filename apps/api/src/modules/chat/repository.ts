// Drizzle repository for per-project chat threads and messages.
import type {
  ChatMessage,
  ChatMessageRole,
  ChatThread,
  MessageAttachment,
  PickedElement,
} from "@autobiz/types";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { chatMessages, chatThreads } from "../../db/schema/index";

function toChatThread(row: typeof chatThreads.$inferSelect): ChatThread {
  return {
    id: row.id,
    projectId: row.projectId,
    title: row.title,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
  };
}

function toChatMessage(row: typeof chatMessages.$inferSelect): ChatMessage {
  return {
    id: row.id,
    threadId: row.threadId,
    role: row.role,
    content: row.content,
    runId: row.runId,
    attachments: row.attachments,
    element: row.element ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export const chatRepository = {
  async listThreadsByProject(projectId: string): Promise<ChatThread[]> {
    const rows = await db
      .select()
      .from(chatThreads)
      .where(eq(chatThreads.projectId, projectId))
      .orderBy(desc(chatThreads.createdAt));

    return rows.map(toChatThread);
  },

  async findThreadById(threadId: string): Promise<ChatThread | null> {
    const [row] = await db
      .select()
      .from(chatThreads)
      .where(eq(chatThreads.id, threadId))
      .limit(1);

    return row ? toChatThread(row) : null;
  },

  async findThreadByIdAndProject(threadId: string, projectId: string): Promise<ChatThread | null> {
    const [row] = await db
      .select()
      .from(chatThreads)
      .where(and(eq(chatThreads.id, threadId), eq(chatThreads.projectId, projectId)))
      .limit(1);

    return row ? toChatThread(row) : null;
  },

  async createThread(input: {
    projectId: string;
    title: string;
    createdBy: string | null;
  }): Promise<ChatThread> {
    const [row] = await db
      .insert(chatThreads)
      .values({
        projectId: input.projectId,
        title: input.title,
        createdBy: input.createdBy,
      })
      .returning();

    if (!row) {
      throw new Error("Failed to create chat thread");
    }

    return toChatThread(row);
  },

  // Names an empty "+" thread after its first message
  async renameThreadIfTitled(threadId: string, currentTitle: string, title: string): Promise<void> {
    await db
      .update(chatThreads)
      .set({ title })
      .where(and(eq(chatThreads.id, threadId), eq(chatThreads.title, currentTitle)));
  },

  async listMessagesByThread(threadId: string): Promise<ChatMessage[]> {
    const rows = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.threadId, threadId))
      .orderBy(asc(chatMessages.createdAt));

    return rows.map(toChatMessage);
  },

  async findLatestUserMessageByThread(threadId: string): Promise<ChatMessage | null> {
    const [row] = await db
      .select()
      .from(chatMessages)
      .where(and(eq(chatMessages.threadId, threadId), eq(chatMessages.role, "user")))
      .orderBy(desc(chatMessages.createdAt))
      .limit(1);

    return row ? toChatMessage(row) : null;
  },

  async findLatestUserMessageByProject(projectId: string): Promise<ChatMessage | null> {
    const [row] = await db
      .select({ message: chatMessages })
      .from(chatMessages)
      .innerJoin(chatThreads, eq(chatMessages.threadId, chatThreads.id))
      .where(and(eq(chatThreads.projectId, projectId), eq(chatMessages.role, "user")))
      .orderBy(desc(chatMessages.createdAt))
      .limit(1);

    return row ? toChatMessage(row.message) : null;
  },

  async createMessage(input: {
    id?: string;
    threadId: string;
    role: ChatMessageRole;
    content: string;
    runId?: string | null;
    attachments?: MessageAttachment[];
    element?: PickedElement | null;
  }): Promise<ChatMessage> {
    const [row] = await db
      .insert(chatMessages)
      .values({
        ...(input.id ? { id: input.id } : {}),
        threadId: input.threadId,
        role: input.role,
        content: input.content,
        runId: input.runId ?? null,
        attachments: input.attachments ?? [],
        element: input.element ?? null,
      })
      .returning();

    if (!row) {
      throw new Error("Failed to create chat message");
    }

    return toChatMessage(row);
  },
};
