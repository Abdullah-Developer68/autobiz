// Chat service for thread listing, creation, and message history.
import type {
  CreateThreadBody,
  CreateThreadResponse,
  ListMessagesResponse,
  ListThreadsResponse,
} from "@autobiz/types";
import { AppError } from "../../middleware/errors";
import { chatRepository } from "./repository";

export const DEFAULT_THREAD_TITLE = "New conversation";

export function deriveThreadTitle(prompt: string): string {
  const normalized = prompt.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return DEFAULT_THREAD_TITLE;
  }
  return normalized.length > 80 ? `${normalized.slice(0, 77)}...` : normalized;
}

export const chatService = {
  async listThreads(projectId: string): Promise<ListThreadsResponse> {
    const threads = await chatRepository.listThreadsByProject(projectId);
    return { threads };
  },

  async createThread(
    projectId: string,
    userId: string,
    body: CreateThreadBody,
  ): Promise<CreateThreadResponse> {
    const title = body.title?.trim() || DEFAULT_THREAD_TITLE;
    const thread = await chatRepository.createThread({
      projectId,
      title,
      createdBy: userId,
    });
    return { thread };
  },

  async listMessages(threadId: string): Promise<ListMessagesResponse> {
    const thread = await chatRepository.findThreadById(threadId);
    if (!thread) {
      throw new AppError(404, "NOT_FOUND", "Chat thread not found");
    }
    const messages = await chatRepository.listMessagesByThread(threadId);
    return { thread, messages };
  },
};
