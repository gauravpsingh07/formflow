// src/pages/FormsPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { createForm, listForms, deleteForm, cloneForm } from "../lib/forms.api";
import { useNavigate } from "react-router-dom";

import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Badge from "../components/ui/Badge";

function StatusBadge({ status }) {
  const tone = status === "PUBLISHED" ? "lime" : "outline";
  return <Badge tone={tone}>{status}</Badge>;
}

export default function FormsPage() {
  const navigate = useNavigate();

  const [forms, setForms] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [query, setQuery] = useState("");

  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [cloningId, setCloningId] = useState(null);

  const newFormRef = useRef(null);
  const titleInputRef = useRef(null);

  async function refresh() {
    setLoading(true);
    setErr(null);
    try {
      const data = await listForms();
      setForms(data);
    } catch (e) {
      setErr(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onCreate() {
    if (!title.trim()) return;
    setErr(null);
    setCreating(true);
    try {
      const created = await createForm({
        title: title.trim(),
        description: description.trim() || undefined,
      });
      setTitle("");
      setDescription("");
      setForms((prev) => [created, ...prev]);
      titleInputRef.current?.focus();
    } catch (e) {
      setErr(e?.message || String(e));
    } finally {
      setCreating(false);
    }
  }

  function onTopCreateClick() {
    newFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => titleInputRef.current?.focus(), 250);

    if (newFormRef.current) {
      newFormRef.current.classList.add("ring-2", "ring-black/20");
      setTimeout(() => {
        newFormRef.current?.classList.remove("ring-2", "ring-black/20");
      }, 900);
    }
  }

  function onNewBadgeClick() {
    setTitle("");
    setDescription("");
    setQuery("");
    titleInputRef.current?.focus();
  }

  async function onDuplicate(formId) {
    setErr(null);
    setCloningId(formId);
    try {
      const copy = await cloneForm(formId);
      setForms((prev) => [copy, ...prev]);
    } catch (e) {
      setErr(e?.message || String(e));
    } finally {
      setCloningId(null);
    }
  }

  async function onDelete(formId) {
    const ok = confirm("Delete this form permanently? This cannot be undone.");
    if (!ok) return;

    setErr(null);
    setDeletingId(formId);
    try {
      await deleteForm(formId);
      setForms((prev) => prev.filter((f) => f.id !== formId));
    } catch (e) {
      setErr(e?.message || String(e));
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return forms;
    return forms.filter((f) => {
      const t = (f.title || "").toLowerCase();
      const s = (f.slug || "").toLowerCase();
      const d = (f.description || "").toLowerCase();
      return t.includes(q) || s.includes(q) || d.includes(q);
    });
  }, [forms, query]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-3xl font-extrabold">Forms</div>
          <div className="text-sm text-black/60 mt-1">
            Create, manage, and open your form builder.
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={refresh} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </Button>

          <Button
            variant="primary"
            onClick={onTopCreateClick}
            className="whitespace-nowrap"
          >
            Create form
          </Button>
        </div>
      </div>

      {/* Error */}
      {err && (
        <Card
          className="p-4 border-[2px] border-black bg-[#fff1f1]"
          role="alert"
          aria-atomic="true"
        >
          <div className="font-bold">Something went wrong</div>
          <div className="text-sm text-black/70 mt-1">{err}</div>
        </Card>
      )}

      {/* Create + Search row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Create box */}
        <Card ref={newFormRef} className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-extrabold">New form</div>
              <div className="text-xs text-black/60">
                Give it a title (description optional).
              </div>
            </div>
            <button
              type="button"
              onClick={onNewBadgeClick}
              className="cursor-pointer"
              title="Clear and start a new form"
            >
              <Badge tone="lime">New</Badge>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-semibold mb-1">Title</div>
              <Input
                ref={titleInputRef}
                placeholder="e.g., Internship Application"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <div className="text-xs font-semibold mb-1">Description</div>
              <Input
                placeholder="Optional"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <Button
              variant="primary"
              onClick={onCreate}
              disabled={!title.trim() || creating}
            >
              {creating ? "Creating…" : "Create"}
            </Button>

            <Button
              variant="ghost"
              onClick={() => {
                setTitle("");
                setDescription("");
                titleInputRef.current?.focus();
              }}
            >
              Clear
            </Button>
          </div>
        </Card>

        {/* Search box */}
        <Card className="lg:col-span-5 p-5">
          <div className="text-sm font-extrabold">Search</div>
          <div className="text-xs text-black/60">
            Filter by title, slug, or description.
          </div>

          <div className="mt-4">
            <Input
              placeholder="Search forms…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="mt-3 text-xs text-black/60">
            Showing{" "}
            <span className="font-bold text-black">{filtered.length}</span> of{" "}
            <span className="font-bold text-black">{forms.length}</span>
          </div>
        </Card>
      </div>

      {/* List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-5">
              <div className="h-4 w-1/2 bg-black/10 rounded mb-3" />
              <div className="h-3 w-2/3 bg-black/10 rounded mb-2" />
              <div className="h-3 w-1/3 bg-black/10 rounded" />
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="text-xl font-extrabold">
            {forms.length === 0 ? "No forms yet" : "No matches"}
          </div>
          <div className="text-sm text-black/60 mt-2">
            {forms.length === 0
              ? "Create your first form to start building."
              : "Try a different search term."}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((f) => (
            <button
              key={f.id}
              onClick={() => navigate(`/forms/${f.id}`)}
              className="text-left"
            >
              <Card className="p-5 transition hover:translate-y-[-2px] hover:shadow-[0_26px_60px_rgba(0,0,0,0.14)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-lg font-extrabold leading-tight">
                      {f.title}
                    </div>
                    <div className="text-xs text-black/60 mt-1">
                      <span className="font-semibold">Slug:</span>{" "}
                      <span className="font-mono">{f.slug}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <StatusBadge status={f.status} />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicate(f.id);
                      }}
                      disabled={cloningId === f.id}
                      className="h-9 rounded-xl border border-black bg-white px-2 text-xs font-semibold hover:bg-black hover:text-white transition disabled:opacity-60"
                      title="Duplicate form"
                    >
                      {cloningId === f.id ? "…" : "Duplicate"}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(f.id);
                      }}
                      disabled={deletingId === f.id}
                      className="h-9 w-9 rounded-xl border border-black bg-white hover:bg-black hover:text-white transition disabled:opacity-60"
                      title="Delete form"
                    >
                      {deletingId === f.id ? "…" : "✕"}
                    </button>
                  </div>
                </div>

                {f.description ? (
                  <div className="mt-3 text-sm text-black/70 line-clamp-2">
                    {f.description}
                  </div>
                ) : (
                  <div className="mt-3 text-sm text-black/40 italic">
                    No description
                  </div>
                )}

                <div className="mt-4 text-xs text-black/50">
                  Click to open builder →
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
