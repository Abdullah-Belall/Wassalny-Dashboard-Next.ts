const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export type SearchQueryItem = {
  column: string;
  condition: string;
  key: string;
  value: string | number | boolean | string[];
};

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, ...init } = options;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error((err as { message?: string }).message ?? "Request failed");
  }
  return res.json() as Promise<T>;
}

const TOKEN_KEY = "token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

export interface LoginResponse {
  done: boolean;
  access_token: string;
  user: Record<string, unknown>;
}

export function login(phone: string, password: string): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/users/login", {
    method: "POST",
    body: JSON.stringify({ phone, password }),
  });
}

export interface SearchEngineParams {
  entity: string;
  query: SearchQueryItem[];
  add_select?: string[];
  order_by_column?: string;
  order_by_order?: "ASC" | "DESC";
}

export interface SearchEngineResponse<T> {
  data: T[];
  total: number;
}

export function searchEngine<T>(
  params: SearchEngineParams,
  token: string | null,
): Promise<SearchEngineResponse<T>> {
  if (!token) throw new Error("Auth required");
  return apiFetch<SearchEngineResponse<T>>("/search-engine", {
    method: "POST",
    body: JSON.stringify({
      entity: params.entity,
      query: JSON.stringify(params.query),
      add_select: params.add_select ? JSON.stringify(params.add_select) : undefined,
      order_by_column: params.order_by_column,
      order_by_order: params.order_by_order,
    }),
    token,
  });
}

export function adminUpdateDriverStatus(
  driverUserId: string,
  status: "Confirmed" | "Rejected",
  token: string | null,
) {
  if (!token) throw new Error("Auth required");
  return apiFetch(`/users/admin/drivers/${driverUserId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
    token,
  });
}

export function adminUpdateCarStatus(
  carId: string,
  status: "Confirmed" | "Rejected",
  token: string | null,
) {
  if (!token) throw new Error("Auth required");
  return apiFetch(`/cars/admin/${carId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
    token,
  });
}

export function adminBanUser(
  userId: string,
  reason: string,
  token: string | null,
) {
  if (!token) throw new Error("Auth required");
  return apiFetch("/bans/admin", {
    method: "POST",
    body: JSON.stringify({ user_id: userId, reason }),
    token,
  });
}

export function adminUnbanUser(banId: string, token: string | null) {
  if (!token) throw new Error("Auth required");
  return apiFetch(`/bans/admin/${banId}/unban`, {
    method: "PATCH",
    token,
  });
}

export function adminUpdateReport(
  reportId: string,
  body: { status?: string; admin_notes?: string },
  token: string | null,
) {
  if (!token) throw new Error("Auth required");
  return apiFetch(`/reports/admin/${reportId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
    token,
  });
}
