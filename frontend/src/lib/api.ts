const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  import.meta.env.VITE_API_URL ??
  "http://localhost:3000";

const TOKEN_KEY = "token";
const REFRESH_TOKEN_KEY = "refreshToken";

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setRefreshToken(token: string) {
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function clearRefreshToken() {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

// Dedupe concurrent refreshes so a burst of 401s triggers a single call.
let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${BASE_URL}/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clearAccessToken();
          clearRefreshToken();
          return false;
        }
        const data = await res.json();
        if (data?.accessToken) setAccessToken(data.accessToken);
        if (data?.refreshToken) setRefreshToken(data.refreshToken);
        return Boolean(data?.accessToken);
      } catch {
        return false;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

export async function apiFetch<T = any>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true
): Promise<T> {
  const token = getAccessToken();

  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });

  // Transparently refresh an expired access token once, then retry.
  if (res.status === 401 && allowRefresh && getRefreshToken()) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return apiFetch<T>(path, init, false);
    }
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data as T;
}

export async function apiDownload(
  path: string,
  filename: string,
  allowRefresh = true
) {
  const token = getAccessToken();

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // Match apiFetch: refresh an expired access token once, then retry once.
  if (res.status === 401 && allowRefresh && getRefreshToken()) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return apiDownload(path, filename, false);
    }
  }

  if (!res.ok) {
    const text = await res.text();
    let message = `Request failed (${res.status})`;
    try {
      message = JSON.parse(text)?.message || message;
    } catch {
      // response was not JSON; keep the generic message
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function publicFetch<T = any>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  return apiFetch<T>(path, {
    ...init,
    headers: {
      ...(init.headers || {}),
    },
  });
}
