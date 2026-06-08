import { publicFetch } from "./api";

export function getPublicForm(slug) {
  return publicFetch(`/public/forms/${slug}`);
}

export function submitPublicForm(slug, payload) {
  return publicFetch(`/public/forms/${slug}/submit`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
