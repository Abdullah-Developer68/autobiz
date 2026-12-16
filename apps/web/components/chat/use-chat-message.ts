// Reads one message of the open thread from the TanStack Query cache (rows get ids, not message objects).
"use client";

import { useThreadMessages } from "@autobiz/api-client";
import type { ChatMessage } from "@autobiz/types";
import { useActiveThreadId } from "@/stores/chat";

export function useChatMessage(messageId: string): ChatMessage | undefined {
  const threadId = useActiveThreadId();
  const query = useThreadMessages(threadId, {
    select: (data) => ({ ...data, messages: data.messages.filter((m) => m.id === messageId) }),
  });
  return query.data?.messages[0];
}
