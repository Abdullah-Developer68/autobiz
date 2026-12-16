// Typed endpoint functions covering every HTTP route in SPEC Section 8.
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
import { apiFetch, getApiBaseUrl, type RequestOptions } from "./client";

type CallOpts = Pick<RequestOptions, "signal" | "baseUrl" | "headers">;

export function getHealth(opts?: CallOpts): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/api/health", opts);
}

export function getMe(opts?: CallOpts): Promise<MeResponse> {
  return apiFetch<MeResponse>("/api/me", opts);
}

export function listWorkspaces(opts?: CallOpts): Promise<ListWorkspacesResponse> {
  return apiFetch<ListWorkspacesResponse>("/api/workspaces", opts);
}

export function createWorkspace(
  body: CreateWorkspaceBody,
  opts?: CallOpts,
): Promise<CreateWorkspaceResponse> {
  return apiFetch<CreateWorkspaceResponse>("/api/workspaces", {
    ...opts,
    method: "POST",
    body,
  });
}

export function activateWorkspace(
  workspaceId: string,
  opts?: CallOpts,
): Promise<ActivateWorkspaceResponse> {
  return apiFetch<ActivateWorkspaceResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/activate`,
    { ...opts, method: "POST" },
  );
}

export function listWorkspaceMembers(
  workspaceId: string,
  opts?: CallOpts,
): Promise<ListWorkspaceMembersResponse> {
  return apiFetch<ListWorkspaceMembersResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/members`,
    opts,
  );
}

export function inviteWorkspaceMember(
  workspaceId: string,
  body: InviteMemberBody,
  opts?: CallOpts,
): Promise<InviteMemberResponse> {
  return apiFetch<InviteMemberResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/members`,
    { ...opts, method: "POST", body },
  );
}

export function updateWorkspaceMemberRole(
  workspaceId: string,
  memberId: string,
  body: UpdateMemberRoleBody,
  opts?: CallOpts,
): Promise<UpdateMemberRoleResponse> {
  return apiFetch<UpdateMemberRoleResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(memberId)}`,
    { ...opts, method: "PATCH", body },
  );
}

export function removeWorkspaceMember(
  workspaceId: string,
  memberId: string,
  opts?: CallOpts,
): Promise<RemoveMemberResponse> {
  return apiFetch<RemoveMemberResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(memberId)}`,
    { ...opts, method: "DELETE" },
  );
}

export function listProjects(
  workspaceId: string,
  opts?: CallOpts,
): Promise<ListProjectsResponse> {
  return apiFetch<ListProjectsResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/projects`,
    opts,
  );
}

export function createProject(
  workspaceId: string,
  body: CreateProjectBody,
  opts?: CallOpts,
): Promise<CreateProjectResponse> {
  return apiFetch<CreateProjectResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/projects`,
    { ...opts, method: "POST", body },
  );
}

export function getProject(projectId: string, opts?: CallOpts): Promise<ProjectDetailResponse> {
  return apiFetch<ProjectDetailResponse>(`/api/projects/${encodeURIComponent(projectId)}`, opts);
}

export function listBlueprints(
  projectId: string,
  opts?: CallOpts,
): Promise<ListBlueprintsResponse> {
  return apiFetch<ListBlueprintsResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/blueprints`,
    opts,
  );
}

export function approveBlueprint(
  projectId: string,
  blueprintId: string,
  body: ApproveBlueprintBody = {},
  opts?: CallOpts,
): Promise<ApproveBlueprintResponse> {
  return apiFetch<ApproveBlueprintResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/blueprints/${encodeURIComponent(blueprintId)}/approve`,
    { ...opts, method: "POST", body },
  );
}

export function listProjectFiles(
  projectId: string,
  opts?: CallOpts,
): Promise<ListProjectFilesResponse> {
  return apiFetch<ListProjectFilesResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/files`,
    opts,
  );
}

export function uploadProjectFiles(
  projectId: string,
  files: ReadonlyArray<File>,
  opts?: CallOpts,
): Promise<UploadProjectFilesResponse> {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  return apiFetch<UploadProjectFilesResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/files`,
    { ...opts, method: "POST", body: form },
  );
}

// Direct URL for <img> tags (cookie auth, same site)
export function fileContentUrl(fileId: string): string {
  return `${getApiBaseUrl()}/api/files/${encodeURIComponent(fileId)}/content`;
}

export function getSite(
  projectId: string,
  query: { wake?: boolean } = {},
  opts?: CallOpts,
): Promise<GetSiteResponse> {
  return apiFetch<GetSiteResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/site${query.wake ? "?wake=1" : ""}`,
    opts,
  );
}

export function buildSite(
  projectId: string,
  body: BuildSiteBody = {},
  opts?: CallOpts,
): Promise<BuildSiteResponse> {
  return apiFetch<BuildSiteResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/site/build`,
    { ...opts, method: "POST", body },
  );
}

export function listThreads(projectId: string, opts?: CallOpts): Promise<ListThreadsResponse> {
  return apiFetch<ListThreadsResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/threads`,
    opts,
  );
}

export function createThread(
  projectId: string,
  body: CreateThreadBody = {},
  opts?: CallOpts,
): Promise<CreateThreadResponse> {
  return apiFetch<CreateThreadResponse>(
    `/api/projects/${encodeURIComponent(projectId)}/threads`,
    { ...opts, method: "POST", body },
  );
}

export function listThreadMessages(
  threadId: string,
  opts?: CallOpts,
): Promise<ListMessagesResponse> {
  return apiFetch<ListMessagesResponse>(
    `/api/threads/${encodeURIComponent(threadId)}/messages`,
    opts,
  );
}

export function startAgentRun(
  projectId: string,
  body: StartAgentRunBody,
  opts?: CallOpts,
): Promise<StartAgentRunResponse> {
  return apiFetch<StartAgentRunResponse>(`/api/projects/${encodeURIComponent(projectId)}/runs`, {
    ...opts,
    method: "POST",
    body,
  });
}

export function listCredentials(
  workspaceId: string,
  opts?: CallOpts,
): Promise<ListCredentialsResponse> {
  return apiFetch<ListCredentialsResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/credentials`,
    opts,
  );
}

export function createCredential(
  workspaceId: string,
  body: CreateCredentialBody,
  opts?: CallOpts,
): Promise<CreateCredentialResponse> {
  return apiFetch<CreateCredentialResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/credentials`,
    { ...opts, method: "POST", body },
  );
}

export function deleteCredential(
  workspaceId: string,
  credentialId: string,
  opts?: CallOpts,
): Promise<DeleteCredentialResponse> {
  return apiFetch<DeleteCredentialResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/credentials/${encodeURIComponent(credentialId)}`,
    { ...opts, method: "DELETE" },
  );
}

export function listAuditLogs(
  workspaceId: string,
  query?: ListAuditLogsQuery,
  opts?: CallOpts,
): Promise<ListAuditLogsResponse> {
  const params = new URLSearchParams();
  if (query?.limit !== undefined) {
    params.set("limit", String(query.limit));
  }
  if (query?.action) {
    params.set("action", query.action);
  }
  const qs = params.toString();
  const suffix = qs.length > 0 ? `?${qs}` : "";
  return apiFetch<ListAuditLogsResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/audit-logs${suffix}`,
    opts,
  );
}
