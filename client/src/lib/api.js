const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/v1";

let refreshPromise = null;

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(message, status, code, requestId) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

async function tryRefreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}, _retried = false) {
  const { method = "GET", body, headers = {}, skipAuthRefresh = false } = options;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 401 && !skipAuthRefresh && !_retried) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiRequest(path, options, true);
    }
  }

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    const message =
      data?.error?.message || data?.message || `Request failed (${response.status})`;
    const code = data?.error?.code || "REQUEST_FAILED";
    throw new ApiError(message, response.status, code, data?.requestId);
  }

  return data;
}
