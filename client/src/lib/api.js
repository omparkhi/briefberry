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

export async function uploadBusinessDocument(file, organizationId, signal, onProgress, previous = [], retried = false) {
  const xhr = new XMLHttpRequest();
  xhr.open("POST", API_BASE + "/business-profile/documents");
  xhr.withCredentials = true;
  xhr.timeout = 390000;
  xhr.setRequestHeader("Accept", "application/x-ndjson");
  if (previous.length) xhr.setRequestHeader("X-Document-Ids", previous.join(","));
  xhr.setRequestHeader("Content-Type", "application/octet-stream");
  xhr.setRequestHeader("X-Organization-Id", organizationId);
  xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
  xhr.upload.onprogress = (event) => {
    if (event.lengthComputable) onProgress(Math.floor(100 * event.loaded / event.total));
  };
  xhr.onprogress = () => {
    const line = xhr.responseText.split("\n").at(-2);
    if (!line) return;
    try {
      const { readingPage } = JSON.parse(line);
      if (readingPage) onProgress("Reading scanned page " + readingPage + "…");
    } catch { /* Wait for the final response. */ }
  };
  const abort = () => xhr.abort();
  signal.throwIfAborted();
  signal.addEventListener("abort", abort);
  try {
    await new Promise((resolve, reject) => {
      xhr.onload = resolve;
      xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject(new Error("Upload interrupted. Please retry."));
      xhr.send(file);
    });
  } finally {
    signal.removeEventListener("abort", abort);
  }
  if (xhr.status === 401 && !retried && await tryRefreshSession()) {
    return uploadBusinessDocument(file, organizationId, signal, onProgress, previous, true);
  }
  let response;
  try {
    response = JSON.parse(xhr.responseText.trim().split("\n").at(-1));
  } catch { /* Proxy and rate-limit errors can be plain text. */ }
  if (![200, 201].includes(xhr.status) || !response?.success || !response.document?.id) {
    throw new Error(response?.error?.message || (xhr.status === 429
      ? "Too many uploads. Wait a minute and retry." : "Upload failed. Please retry."));
  }
  return response.document;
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
