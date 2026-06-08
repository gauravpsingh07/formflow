import { apiFetch, setAccessToken, clearAccessToken } from "../../lib/api";

export async function register(email, password) {
  const res = await apiFetch("/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  setAccessToken(res.accessToken);
  return res;
}

export async function login(email, password) {
  const res = await apiFetch("/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  setAccessToken(res.accessToken);
  return res;
}

export async function me() {
  return apiFetch("/v1/auth/me");
}

export function logout() {
  clearAccessToken();
}
