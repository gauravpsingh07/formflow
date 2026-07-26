import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import Textarea from "../components/ui/Textarea";
import {
  createField,
  deleteField,
  getForm,
  listFields,
  publishForm,
  reorderFields,
  unpublishForm,
  updateField,
  updateForm,
} from "../lib/forms.api";

function PreviewField({ field }) {
  const label = field.label || "Untitled";
  const required = field.required ? " *" : "";
  const options = Array.isArray(field.options) ? field.options : [];

  const labelNode = (
    <div className="mb-2 font-extrabold">
      {label}
      <span className="text-red-500">{required}</span>
    </div>
  );

  if (["TEXT", "EMAIL", "NUMBER", "DATE"].includes(field.type)) {
    const typeMap = {
      TEXT: "text",
      EMAIL: "email",
      NUMBER: "number",
      DATE: "date",
    };

    return (
      <label className="block mb-5">
        {labelNode}
        <Input type={typeMap[field.type]} placeholder={field.placeholder || ""} />
      </label>
    );
  }

  if (field.type === "TEXTAREA") {
    return (
      <label className="block mb-5">
        {labelNode}
        <Textarea rows={5} placeholder={field.placeholder || ""} />
      </label>
    );
  }

  if (field.type === "SELECT") {
    return (
      <label className="block mb-5">
        {labelNode}
        <select className="w-full rounded-full border border-black px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-black/20 bg-white">
          {options.length ? (
            options.map((option) => <option key={option}>{option}</option>)
          ) : (
            <option>No options yet</option>
          )}
        </select>
      </label>
    );
  }

  if (field.type === "RADIO" || field.type === "CHECKBOX") {
    return (
      <div className="mb-5">
        {labelNode}
        <div className="space-y-2">
          {options.length ? (
            options.map((option) => (
              <label key={option} className="flex items-center gap-2 text-sm">
                <input type={field.type === "RADIO" ? "radio" : "checkbox"} />
                <span>{option}</span>
              </label>
            ))
          ) : (
            <div className="text-sm text-black/50">Add options to preview choices.</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-5 text-sm text-black/60">
      {labelNode}
      Unsupported type: {field.type}
    </div>
  );
}

function TypePill({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-black px-3 py-2 text-sm font-semibold hover:bg-black hover:text-white transition"
    >
      {children}
    </button>
  );
}

function formatDate(value) {
  if (!value) return "Not published";
  return new Date(value).toLocaleString();
}

export default function FormBuilderPage() {
  const { formId } = useParams();

  const [form, setForm] = useState(null);
  const [fields, setFields] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingForm, setSavingForm] = useState(false);
  const [err, setErr] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [slug, setSlug] = useState("");

  const [editLabel, setEditLabel] = useState("");
  const [editRequired, setEditRequired] = useState(false);
  const [editPlaceholder, setEditPlaceholder] = useState("");
  const [editOptions, setEditOptions] = useState("");

  const sortedFields = useMemo(
    () => [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [fields]
  );

  const selected = useMemo(
    () => sortedFields.find((field) => field.id === selectedId) ?? null,
    [sortedFields, selectedId]
  );

  const refreshAll = useCallback(async (nextSelectedId) => {
    if (!formId) return;

    setLoading(true);
    setErr(null);

    try {
      const [nextForm, nextFields] = await Promise.all([
        getForm(formId),
        listFields(formId),
      ]);

      setForm(nextForm);
      setFields(nextFields);
      setTitle(nextForm.title || "");
      setDescription(nextForm.description || "");
      setSlug(nextForm.slug || "");

      const fallbackId = nextSelectedId || nextFields[0]?.id || null;
      setSelectedId((current) =>
        nextFields.some((field) => field.id === current) ? current : fallbackId
      );
    } catch (error) {
      setErr(error?.message || "Failed to load form");
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!selected) return;

    setEditLabel(selected.label || "");
    setEditRequired(Boolean(selected.required));
    setEditPlaceholder(selected.placeholder || "");
    setEditOptions(
      Array.isArray(selected.options) ? selected.options.join("\n") : ""
    );
  }, [selected]);

  async function handleFormSave() {
    if (!formId) return;

    setSavingForm(true);
    setErr(null);

    try {
      const updated = await updateForm(formId, {
        title,
        description,
        slug,
      });
      setForm(updated);
      setTitle(updated.title || "");
      setDescription(updated.description || "");
      setSlug(updated.slug || "");
    } catch (error) {
      setErr(error?.message || "Failed to save form settings");
    } finally {
      setSavingForm(false);
    }
  }

  async function handlePublishToggle() {
    if (!formId || !form) return;

    setErr(null);
    setSavingForm(true);

    try {
      const updated =
        form.status === "PUBLISHED"
          ? await unpublishForm(formId)
          : await publishForm(formId);
      setForm(updated);
    } catch (error) {
      setErr(error?.message || "Failed to update publish state");
    } finally {
      setSavingForm(false);
    }
  }

  async function addField(type) {
    if (!formId) return;

    const defaults = {
      TEXT: { label: "Short answer", placeholder: "Type here..." },
      EMAIL: { label: "Email", placeholder: "you@example.com" },
      NUMBER: { label: "Number", placeholder: "42" },
      DATE: { label: "Date", placeholder: null },
      TEXTAREA: { label: "Long answer", placeholder: "Share more..." },
      SELECT: { label: "Select", options: ["Option 1", "Option 2"] },
      RADIO: { label: "Choose one", options: ["Option 1", "Option 2"] },
      CHECKBOX: { label: "Choose any", options: ["Option 1", "Option 2"] },
    };

    try {
      const created = await createField(formId, {
        type,
        label: defaults[type]?.label || "Untitled",
        placeholder: defaults[type]?.placeholder ?? null,
        options: defaults[type]?.options ?? null,
      });
      await refreshAll(created.id);
    } catch (error) {
      setErr(error?.message || "Failed to create field");
    }
  }

  async function saveSelected() {
    if (!formId || !selected) return;

    setErr(null);

    try {
      await updateField(formId, selected.id, {
        label: editLabel,
        required: editRequired,
        placeholder: editPlaceholder || null,
        options:
          selected.type === "SELECT" ||
          selected.type === "RADIO" ||
          selected.type === "CHECKBOX"
            ? editOptions
                .split("\n")
                .map((item) => item.trim())
                .filter(Boolean)
            : undefined,
      });
      await refreshAll(selected.id);
    } catch (error) {
      setErr(error?.message || "Failed to save field");
    }
  }

  async function removeSelected() {
    if (!formId || !selected) return;
    if (!window.confirm("Delete this field?")) return;

    try {
      await deleteField(formId, selected.id);
      const remaining = sortedFields.filter((field) => field.id !== selected.id);
      await refreshAll(remaining[0]?.id || null);
    } catch (error) {
      setErr(error?.message || "Failed to delete field");
    }
  }

  async function moveSelected(direction) {
    if (!formId || !selected) return;

    const items = [...sortedFields];
    const index = items.findIndex((field) => field.id === selected.id);
    const target = index + direction;

    if (index < 0 || target < 0 || target >= items.length) return;

    [items[index], items[target]] = [items[target], items[index]];

    try {
      const updated = await reorderFields(
        formId,
        items.map((field) => field.id)
      );
      setFields(updated);
    } catch (error) {
      setErr(error?.message || "Failed to reorder fields");
    }
  }

  async function copyPublicLink() {
    if (!form?.slug) return;
    const url = `${window.location.origin}/f/${form.slug}`;
    await navigator.clipboard.writeText(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-3xl font-extrabold">Form Builder</div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-black/60">
            <span className="font-bold text-black">{form?.title || "Loading..."}</span>
            <span className="text-black/30" aria-hidden="true">/</span>
            <Badge tone={form?.status === "PUBLISHED" ? "lime" : "outline"}>
              {form?.status || "DRAFT"}
            </Badge>
            <span className="text-black/30" aria-hidden="true">/</span>
            <span className="font-mono">{form?.slug || formId}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link to={`/forms/${formId}/responses`}>
            <Button variant="secondary">Responses</Button>
          </Link>
          <Link to={`/analytics?formId=${formId}`}>
            <Button variant="secondary">Analytics</Button>
          </Link>
          {form?.status === "PUBLISHED" && (
            <>
              <Link to={`/f/${form.slug}`} target="_blank" rel="noreferrer">
                <Button variant="secondary">Open public form</Button>
              </Link>
              <Button variant="secondary" onClick={copyPublicLink}>
                Copy public link
              </Button>
            </>
          )}
        </div>
      </div>

      {err && (
        <Card
          className="p-4 border-[2px] border-black bg-[#fff1f1]"
          role="alert"
          aria-atomic="true"
        >
          <div className="font-bold">Something went wrong</div>
          <div className="mt-1 text-sm text-black/70">{err}</div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Form settings</div>
                <div className="text-xs text-black/60">
                  Update the title, slug, and publish state.
                </div>
              </div>
              <Badge tone="outline">{form?._count?.responses ?? 0} responses</Badge>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <div className="mb-1 text-xs font-semibold">Title</div>
                <Input value={title} onChange={(event) => setTitle(event.target.value)} />
              </div>
              <div>
                <div className="mb-1 text-xs font-semibold">Description</div>
                <Textarea
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
              <div>
                <div className="mb-1 text-xs font-semibold">Slug</div>
                <Input value={slug} onChange={(event) => setSlug(event.target.value)} />
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-black/10 bg-white p-4 text-sm">
              <div className="font-semibold text-black">Publish status</div>
              <div className="mt-1 text-black/60">
                {form?.status === "PUBLISHED"
                  ? `Live since ${formatDate(form?.publishedAt)}`
                  : "Still a draft. Publish when the form is ready."}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={handleFormSave}
                disabled={savingForm || loading}
              >
                {savingForm ? "Saving..." : "Save settings"}
              </Button>
              <Button
                variant={form?.status === "PUBLISHED" ? "danger" : "secondary"}
                onClick={handlePublishToggle}
                disabled={savingForm || loading}
              >
                {form?.status === "PUBLISHED" ? "Unpublish" : "Publish"}
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Fields</div>
                <div className="text-xs text-black/60">
                  Add, arrange, and edit your questions.
                </div>
              </div>
              <Badge tone="outline">{sortedFields.length} fields</Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <TypePill onClick={() => addField("TEXT")}>+ Text</TypePill>
              <TypePill onClick={() => addField("EMAIL")}>+ Email</TypePill>
              <TypePill onClick={() => addField("NUMBER")}>+ Number</TypePill>
              <TypePill onClick={() => addField("TEXTAREA")}>+ Textarea</TypePill>
              <TypePill onClick={() => addField("SELECT")}>+ Select</TypePill>
              <TypePill onClick={() => addField("RADIO")}>+ Radio</TypePill>
              <TypePill onClick={() => addField("CHECKBOX")}>+ Checkbox</TypePill>
              <TypePill onClick={() => addField("DATE")}>+ Date</TypePill>
            </div>

            <div className="mt-5">
              {loading ? (
                <div className="text-sm text-black/60">Loading...</div>
              ) : !sortedFields.length ? (
                <div className="text-sm text-black/60">No fields yet.</div>
              ) : (
                <ul className="space-y-2">
                  {sortedFields.map((field) => {
                    const active = field.id === selectedId;
                    return (
                      <li key={field.id}>
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedId(field.id)}
                          onKeyDown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setSelectedId(field.id);
                            }
                          }}
                          className={
                            "w-full rounded-2xl border px-4 py-3 text-left transition " +
                            (active
                              ? "border-black bg-[var(--lime)]"
                              : "border-black/15 bg-white hover:border-black/30")
                          }
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="font-extrabold">{field.label}</div>
                              <div className="mt-1 text-xs text-black/60">
                                {field.type} / order {field.order}
                                {field.required ? " / required" : ""}
                              </div>
                            </div>
                            {active && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  aria-label={`Move ${field.label} up`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    moveSelected(-1);
                                  }}
                                  className="h-9 w-9 rounded-xl border border-black bg-white hover:bg-black hover:text-white transition"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move ${field.label} down`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    moveSelected(1);
                                  }}
                                  className="h-9 w-9 rounded-xl border border-black bg-white hover:bg-black hover:text-white transition"
                                >
                                  ↓
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Field editor</div>
                <div className="text-xs text-black/60">
                  Fine tune the selected field.
                </div>
              </div>
              <Badge tone="outline">{selected?.type || "None"}</Badge>
            </div>

            {!selected ? (
              <div className="mt-4 text-sm text-black/60">Select a field to edit.</div>
            ) : (
              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1 text-xs font-semibold">Label</div>
                  <Input
                    value={editLabel}
                    onChange={(event) => setEditLabel(event.target.value)}
                  />
                </div>

                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={editRequired}
                    onChange={(event) => setEditRequired(event.target.checked)}
                  />
                  Required
                </label>

                <div>
                  <div className="mb-1 text-xs font-semibold">Placeholder</div>
                  <Input
                    value={editPlaceholder}
                    onChange={(event) => setEditPlaceholder(event.target.value)}
                  />
                </div>

                {["SELECT", "RADIO", "CHECKBOX"].includes(selected.type) && (
                  <div>
                    <div className="mb-1 text-xs font-semibold">Options</div>
                    <Textarea
                      rows={5}
                      value={editOptions}
                      onChange={(event) => setEditOptions(event.target.value)}
                    />
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button variant="primary" onClick={saveSelected}>
                    Save field
                  </Button>
                  <Button variant="danger" onClick={removeSelected}>
                    Delete field
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-8">
          <Card className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Preview</div>
                <div className="text-xs text-black/60">
                  This is what respondents will see on the public page.
                </div>
              </div>
              <Badge tone="outline">Live</Badge>
            </div>

            <div className="mt-4 rounded-[var(--radius)] border border-black/15 bg-white p-6">
              {sortedFields.length ? (
                sortedFields.map((field) => (
                  <PreviewField key={field.id} field={field} />
                ))
              ) : (
                <div className="text-sm text-black/60">
                  Add fields on the left to start building your form.
                </div>
              )}

              {sortedFields.length > 0 && (
                <div className="mt-6">
                  <Button type="button" variant="primary" disabled>
                    Submit preview
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
