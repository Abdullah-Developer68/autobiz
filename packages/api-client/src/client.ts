// Framework-agnostic HTTP client with cookie auth and SPEC error envelope parsing.
import { ApiErrorEnvelopeSchema } from "@autobiz/schemas";

export type ApiClientConfig = {
  baseUrl: string;
  fetchImpl?: typeof fetch;
};

const DEFAULT_BASE_URL = "http://localhost:4000";

let activeConfig: ApiClientConfig = {
  baseUrl: DEFAULT_BASE_URL,
};

export function configureApiClient(config: Partial<ApiClientConfig>): void {
  activeConfig = {
    ...activeConfig,
    ...config,
    baseUrl: (config.baseUrl ?? activeConfig.baseUrl).replace(/\/+$/, ""),
  };
}

export function getApiBaseUrl(): string {
  return activeConfig.baseUrl;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  baseUrl?: string;
};

export async function apiFetch<TResponse>(
  path: string,
  options: RequestOptions = {},
): Promise<TResponse> {
  const baseUrl = (options.baseUrl ?? activeConfig.baseUrl).replace(/\/+$/, "");
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const fetchFn = activeConfig.fetchImpl ?? fetch;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  // FormData bodies (file uploads) set their own multipart Content-Type
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body !== undefined && !isForm) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetchFn(url, {
    method: options.method ?? "GET",
    credentials: "include",
    headers,
    body: isForm
      ? (options.body as FormData)
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
    signal: options.signal,
  });

  const text = await response.text();
  let parsed: unknown = undefined;

  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = undefined;
    }
  }

  if (!response.ok) {
    const envelope = ApiErrorEnvelopeSchema.safeParse(parsed);
    if (envelope.success) {
      throw new ApiError(
        response.status,
        envelope.data.error.code,
        envelope.data.error.message,
        envelope.data.error.details,
      );
    }
    throw new ApiError(
      response.status,
      "HTTP_ERROR",
      response.statusText || `Request failed with status ${response.status}`,
      parsed,
    );
  }

  return parsed as TResponse;
}
