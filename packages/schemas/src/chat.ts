// Chat thread and message schemas.
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema } from "./common";
import { ProjectFileKindSchema } from "./files";
import { PickedElementSchema } from "./site";

export const ChatMessageRoleSchema = z.enum(["user", "assistant", "system"]);

export const ChatThreadSchema = z.object({
  id: UuidSchema,
  projectId: UuidSchema,
  title: z.string().min(1),
  createdBy: UuidSchema.nullable(),
  createdAt: IsoTimestampSchema,
});

// File chip shown on a sent message
export const MessageAttachmentSchema = z.object({
  fileId: UuidSchema,
  name: z.string().min(1),
  kind: ProjectFileKindSchema,
});

export const ChatMessageSchema = z.object({
  id: UuidSchema,
  threadId: UuidSchema,
  role: ChatMessageRoleSchema,
  content: z.string(),
  runId: UuidSchema.nullable(),
  attachments: z.array(MessageAttachmentSchema),
  element: PickedElementSchema.nullable(),
  createdAt: IsoTimestampSchema,
});

export const ListThreadsParamsSchema = z.object({
  projectId: UuidSchema,
});

export const ListThreadsResponseSchema = z.object({
  threads: z.array(ChatThreadSchema),
});

export const CreateThreadBodySchema = z.object({
  title: z.string().min(1).max(160).optional(),
});

export const CreateThreadResponseSchema = z.object({
  thread: ChatThreadSchema,
});

export const ThreadIdParamsSchema = z.object({
  threadId: UuidSchema,
});

export const ListMessagesResponseSchema = z.object({
  thread: ChatThreadSchema,
  messages: z.array(ChatMessageSchema),
});

export type ChatMessageRole = z.infer<typeof ChatMessageRoleSchema>;
export type ChatThread = z.infer<typeof ChatThreadSchema>;
export type MessageAttachment = z.infer<typeof MessageAttachmentSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type ListThreadsParams = z.infer<typeof ListThreadsParamsSchema>;
export type ListThreadsResponse = z.infer<typeof ListThreadsResponseSchema>;
export type CreateThreadBody = z.infer<typeof CreateThreadBodySchema>;
export type CreateThreadResponse = z.infer<typeof CreateThreadResponseSchema>;
export type ThreadIdParams = z.infer<typeof ThreadIdParamsSchema>;
export type ListMessagesResponse = z.infer<typeof ListMessagesResponseSchema>;
