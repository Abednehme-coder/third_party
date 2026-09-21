const TOKEN_KEY = "tp_access";

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function parsePayload(raw: string): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function extractErrorMessage(payload: unknown, fallback = "Request failed"): string {
  if (!payload) return fallback;
  if (typeof payload === "string") return payload;
  if (typeof payload === "object") {
    const r = payload as Record<string, unknown>;
    if (typeof r.detail === "string") return r.detail;
    if (typeof r.detail_en === "string") return r.detail_en;
    if (typeof r.message === "string") return r.message;
    const first = Object.values(r)[0];
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
    if (typeof first === "string") return first;
  }
  return fallback;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

interface RequestOptions<TBody> {
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: TBody;
  auth?: boolean;
}

export async function apiRequest<TResponse = unknown, TBody = unknown>({
  path,
  method = "GET",
  body,
  auth = false,
}: RequestOptions<TBody>): Promise<TResponse> {
  const headers = new Headers({ "Content-Type": "application/json" });

  if (auth) {
    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const rawPayload = await response.text();
  const payload = parsePayload(rawPayload);

  if (!response.ok) {
    if (response.status === 401) {
      clearToken();
      window.location.href = "/login?expired=1";
    }
    throw new ApiError(extractErrorMessage(payload), response.status, payload);
  }

  return payload as TResponse;
}
