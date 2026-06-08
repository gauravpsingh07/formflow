import { apiFetch } from "./api";

export function listWebhooks() {
  return apiFetch("/v1/webhooks");
}

export function createWebhook(payload) {
  return apiFetch("/v1/webhooks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateWebhook(id, payload) {
  return apiFetch(`/v1/webhooks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteWebhook(id) {
  return apiFetch(`/v1/webhooks/${id}`, {
    method: "DELETE",
  });
}

export function testWebhook(id) {
  return apiFetch(`/v1/webhooks/${id}/test`, {
    method: "POST",
  });
}

export function listWebhookDeliveries(id) {
  return apiFetch(`/v1/webhooks/${id}/deliveries`);
}
