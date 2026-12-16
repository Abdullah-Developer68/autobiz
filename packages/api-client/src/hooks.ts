// TanStack Query v5 hooks shared across web and mobile.
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";
import type {
  ActivateWorkspaceResponse,
  ApproveBlueprintBody,
  ApproveBlueprintResponse,
  BuildSiteBody,
  BuildSiteResponse,
  GetSiteResponse,
  ListProjectFilesResponse,
  UploadProjectFilesResponse,
  CreateCredentialBody,
  CreateCredentialResponse,
  CreateProjectBody,
  CreateProjectResponse,
  CreateThreadBody,
  CreateThreadResponse,
  CreateWorkspaceBody,
  CreateWorkspaceResponse,
  DeleteCredentialResponse,
  HealthResponse,
  InviteMemberBody,
  InviteMemberResponse,
  ListAuditLogsQuery,
  ListAuditLogsResponse,
  ListBlueprintsResponse,
  ListCredentialsResponse,
  ListMessagesResponse,
  ListProjectsResponse,
  ListThreadsResponse,
  ListWorkspaceMembersResponse,
  ListWorkspacesResponse,
  MeResponse,
  ProjectDetailResponse,
  RemoveMemberResponse,
  StartAgentRunBody,
  StartAgentRunResponse,
  UpdateMemberRoleBody,
  UpdateMemberRoleResponse,
} from "@autobiz/types";
import type { ApiError } from "./client";
import * as endpoints from "./endpoints";
import { queryKeys } from "./query-keys";

export function useHealth(
  options?: Omit<UseQueryOptions<HealthResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.health.all,
    queryFn: ({ signal }) => endpoints.getHealth({ signal }),
    ...options,
  });
}

export function useMe(
  options?: Omit<UseQueryOptions<MeResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: ({ signal }) => endpoints.getMe({ signal }),
    ...options,
  });
}

export function useWorkspaces(
  options?: Omit<UseQueryOptions<ListWorkspacesResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.workspace.list(),
    queryFn: ({ signal }) => endpoints.listWorkspaces({ signal }),
    ...options,
  });
}

export function useCreateWorkspace(
  options?: UseMutationOptions<CreateWorkspaceResponse, ApiError, CreateWorkspaceBody>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => endpoints.createWorkspace(body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.workspace.all });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useActivateWorkspace(
  options?: UseMutationOptions<ActivateWorkspaceResponse, ApiError, string>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId) => endpoints.activateWorkspace(workspaceId),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
      void qc.invalidateQueries({ queryKey: queryKeys.workspace.list() });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useWorkspaceMembers(
  workspaceId: string | null | undefined,
  options?: Omit<UseQueryOptions<ListWorkspaceMembersResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.workspace.members(workspaceId ?? ""),
    queryFn: ({ signal }) => endpoints.listWorkspaceMembers(workspaceId!, { signal }),
    enabled: Boolean(workspaceId),
    ...options,
  });
}

export function useInviteWorkspaceMember(
  workspaceId: string,
  options?: UseMutationOptions<InviteMemberResponse, ApiError, InviteMemberBody>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => endpoints.inviteWorkspaceMember(workspaceId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.workspace.members(workspaceId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useUpdateWorkspaceMemberRole(
  workspaceId: string,
  options?: UseMutationOptions<
    UpdateMemberRoleResponse,
    ApiError,
    { memberId: string; body: UpdateMemberRoleBody }
  >,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, body }) =>
      endpoints.updateWorkspaceMemberRole(workspaceId, memberId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.workspace.members(workspaceId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useRemoveWorkspaceMember(
  workspaceId: string,
  options?: UseMutationOptions<RemoveMemberResponse, ApiError, string>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (memberId) => endpoints.removeWorkspaceMember(workspaceId, memberId),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.workspace.members(workspaceId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useProjects(
  workspaceId: string | null | undefined,
  options?: Omit<UseQueryOptions<ListProjectsResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.project.list(workspaceId ?? ""),
    queryFn: ({ signal }) => endpoints.listProjects(workspaceId!, { signal }),
    enabled: Boolean(workspaceId),
    ...options,
  });
}

export function useCreateProject(
  workspaceId: string,
  options?: UseMutationOptions<CreateProjectResponse, ApiError, CreateProjectBody>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => endpoints.createProject(workspaceId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.project.list(workspaceId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useProject(
  projectId: string | null | undefined,
  options?: Omit<UseQueryOptions<ProjectDetailResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.project.detail(projectId ?? ""),
    queryFn: ({ signal }) => endpoints.getProject(projectId!, { signal }),
    enabled: Boolean(projectId),
    ...options,
  });
}

export function useBlueprints(
  projectId: string | null | undefined,
  options?: Omit<UseQueryOptions<ListBlueprintsResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.blueprint.list(projectId ?? ""),
    queryFn: ({ signal }) => endpoints.listBlueprints(projectId!, { signal }),
    enabled: Boolean(projectId),
    ...options,
  });
}

export function useApproveBlueprint(
  projectId: string,
  options?: UseMutationOptions<
    ApproveBlueprintResponse,
    ApiError,
    { blueprintId: string } & ApproveBlueprintBody
  >,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ blueprintId, ...body }) =>
      endpoints.approveBlueprint(projectId, blueprintId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.project.detail(projectId) });
      void qc.invalidateQueries({ queryKey: queryKeys.blueprint.list(projectId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useThreads(
  projectId: string | null | undefined,
  options?: Omit<UseQueryOptions<ListThreadsResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.chat.threads(projectId ?? ""),
    queryFn: ({ signal }) => endpoints.listThreads(projectId!, { signal }),
    enabled: Boolean(projectId),
    ...options,
  });
}

export function useCreateThread(
  projectId: string,
  options?: UseMutationOptions<CreateThreadResponse, ApiError, CreateThreadBody | undefined>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => endpoints.createThread(projectId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.chat.threads(projectId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useThreadMessages(
  threadId: string | null | undefined,
  options?: Omit<UseQueryOptions<ListMessagesResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.chat.messages(threadId ?? ""),
    queryFn: ({ signal }) => endpoints.listThreadMessages(threadId!, { signal }),
    enabled: Boolean(threadId),
    ...options,
  });
}

export function useStartAgentRun(
  projectId: string,
  options?: UseMutationOptions<StartAgentRunResponse, ApiError, StartAgentRunBody>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => endpoints.startAgentRun(projectId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.chat.threads(projectId) });
      void qc.invalidateQueries({ queryKey: queryKeys.chat.messages(data.threadId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useProjectFiles(
  projectId: string | null | undefined,
  options?: Omit<UseQueryOptions<ListProjectFilesResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.files.list(projectId ?? ""),
    queryFn: ({ signal }) => endpoints.listProjectFiles(projectId!, { signal }),
    enabled: Boolean(projectId),
    ...options,
  });
}

export function useUploadProjectFiles(
  projectId: string,
  options?: UseMutationOptions<UploadProjectFilesResponse, ApiError, ReadonlyArray<File>>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (files) => endpoints.uploadProjectFiles(projectId, files),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.files.list(projectId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

// Website state; `wake` asks the API to restart a stopped sandbox
export function useSite(
  projectId: string | null | undefined,
  query: { wake?: boolean } = {},
  options?: Omit<UseQueryOptions<GetSiteResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.site.detail(projectId ?? ""),
    queryFn: ({ signal }) => endpoints.getSite(projectId!, query, { signal }),
    enabled: Boolean(projectId),
    ...options,
  });
}

export function useBuildSite(
  projectId: string,
  options?: UseMutationOptions<BuildSiteResponse, ApiError, BuildSiteBody>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => endpoints.buildSite(projectId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.site.detail(projectId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useCredentials(
  workspaceId: string | null | undefined,
  options?: Omit<UseQueryOptions<ListCredentialsResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.vault.credentials(workspaceId ?? ""),
    queryFn: ({ signal }) => endpoints.listCredentials(workspaceId!, { signal }),
    enabled: Boolean(workspaceId),
    ...options,
  });
}

export function useCreateCredential(
  workspaceId: string,
  options?: UseMutationOptions<CreateCredentialResponse, ApiError, CreateCredentialBody>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => endpoints.createCredential(workspaceId, body),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.vault.credentials(workspaceId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useDeleteCredential(
  workspaceId: string,
  options?: UseMutationOptions<DeleteCredentialResponse, ApiError, string>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (credentialId) => endpoints.deleteCredential(workspaceId, credentialId),
    ...options,
    onSuccess: (data, variables, onMutateResult, context) => {
      void qc.invalidateQueries({ queryKey: queryKeys.vault.credentials(workspaceId) });
      options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}

export function useAuditLogs(
  workspaceId: string | null | undefined,
  query?: ListAuditLogsQuery,
  options?: Omit<UseQueryOptions<ListAuditLogsResponse, ApiError>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: queryKeys.audit.logs(workspaceId ?? "", query),
    queryFn: ({ signal }) => endpoints.listAuditLogs(workspaceId!, query, { signal }),
    enabled: Boolean(workspaceId),
    ...options,
  });
}
