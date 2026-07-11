import {
  apiFetch,
  setAccessToken,
  clearAccessToken,
  setRefreshToken,
  clearRefreshToken,
} from "../../lib/api";

function storeTokens(res) {
  if (res?.accessToken) setAccessToken(res.accessToken);
  if (res?.refreshToken) setRefreshToken(res.refreshToken);
}

export async function register(email, password) {
  const res = await apiFetch("/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  storeTokens(res);
  return res;
}

export async function login(email, password) {
  const res = await apiFetch("/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  storeTokens(res);
  return res;
}

export async function me() {
  return apiFetch("/v1/auth/me");
}

export function logout() {
  clearAccessToken();
  clearRefreshToken();
}
