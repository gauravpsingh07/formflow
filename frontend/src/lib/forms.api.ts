import { apiFetch, apiDownload } from "./api";

export type Form = {
  id: string;
  title: string;
  description?: string | null;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    fields: number;
    responses: number;
  };
};

export type FormField = {
  id: string;
  formId: string;
  type: string;
  label: string;
  required: boolean;
  order: number;
  placeholder?: string | null;
  options?: any | null;
  createdAt: string;
  updatedAt: string;
};

export type FormResponseListItem = {
  id: string;
  formId: string;
  createdAt: string;
  durationMs?: number | null;
  answersCount: number;
};

export type FormResponseList = {
  page: number;
  limit: number;
  total: number;
  items: FormResponseListItem[];
};

export type FormResponseAnswer = {
  id: string;
  fieldId: string;
  value: any;
  field?: any;
};

export type FormResponseDetail = {
  id: string;
  formId: string;
  createdAt: string;
  durationMs?: number | null;
  answers: FormResponseAnswer[];
};

export type FormAnalytics = {
  form: {
    id: string;
    title: string;
    slug: string;
    status: "DRAFT" | "PUBLISHED";
    publishedAt?: string | null;
  };
  summary: {
    totalResponses: number;
    responsesInRange: number;
    lastResponseAt?: string | null;
    completionRatePercent: number;
    averageAnswersPerResponse: number;
    averageCompletionTimeSeconds?: number | null;
    totalFields: number;
    requiredFields: number;
  };
  submissionsOverTime: Array<{
    date: string;
    count: number;
  }>;
  fieldSummary: Array<{
    fieldId: string;
    label: string;
    type: string;
    required: boolean;
    responseCount: number;
    completionRatePercent: number;
    topValues: Array<{
      value: string;
      count: number;
    }>;
  }>;
};

export function listForms() {
  return apiFetch<Form[]>("/v1/forms");
}

export function createForm(input: { title: string; description?: string }) {
  return apiFetch<Form>("/v1/forms", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getForm(formId: string) {
  return apiFetch<Form>(`/v1/forms/${formId}`);
}

export function updateForm(
  formId: string,
  payload: { title?: string; description?: string | null; slug?: string }
) {
  return apiFetch<Form>(`/v1/forms/${formId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteForm(formId: string) {
  return apiFetch<{ ok: true }>(`/v1/forms/${formId}`, {
    method: "DELETE",
  });
}

export function cloneForm(formId: string) {
  return apiFetch<Form>(`/v1/forms/${formId}/clone`, {
    method: "POST",
  });
}

export function publishForm(formId: string) {
  return apiFetch<Form>(`/v1/forms/${formId}/publish`, {
    method: "POST",
  });
}

export function unpublishForm(formId: string) {
  return apiFetch<Form>(`/v1/forms/${formId}/unpublish`, {
    method: "POST",
  });
}

export function listFields(formId: string) {
  return apiFetch<FormField[]>(`/v1/forms/${formId}/fields`);
}

export function createField(
  formId: string,
  payload: {
    type: string;
    label: string;
    required?: boolean;
    order?: number;
    placeholder?: string | null;
    options?: any;
  }
) {
  return apiFetch<FormField>(`/v1/forms/${formId}/fields`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateField(
  formId: string,
  fieldId: string,
  payload: {
    label?: string;
    required?: boolean;
    order?: number;
    placeholder?: string | null;
    options?: any;
  }
) {
  return apiFetch<FormField>(`/v1/forms/${formId}/fields/${fieldId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteField(formId: string, fieldId: string) {
  return apiFetch<{ ok: true }>(`/v1/forms/${formId}/fields/${fieldId}`, {
    method: "DELETE",
  });
}

export function reorderFields(formId: string, orderedIds: string[]) {
  return apiFetch<FormField[]>(`/v1/forms/${formId}/fields/reorder`, {
    method: "POST",
    body: JSON.stringify({ orderedIds }),
  });
}

export function listResponses(
  formId: string,
  page = 1,
  limit = 20,
  query = ""
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (query.trim()) {
    params.set("query", query.trim());
  }

  return apiFetch<FormResponseList>(
    `/v1/forms/${formId}/responses?${params.toString()}`
  );
}

export function getResponseDetail(formId: string, responseId: string) {
  return apiFetch<FormResponseDetail>(`/v1/forms/${formId}/responses/${responseId}`);
}

export function exportResponsesCsv(formId: string) {
  return apiDownload(
    `/v1/forms/${formId}/responses/export`,
    `form-${formId}-responses.csv`
  );
}

export function getFormAnalytics(formId: string, days = 14) {
  return apiFetch<FormAnalytics>(`/v1/forms/${formId}/analytics?days=${days}`);
}
