import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import {
  exportResponsesCsv,
  getResponseDetail,
  listResponses,
} from "../lib/forms.api";

function formatDuration(durationMs) {
  if (!durationMs) return "N/A";
  const seconds = Math.round(durationMs / 1000);
  return `${seconds}s`;
}

function formatPreview(detail) {
  if (!detail?.answers?.length) return "No answers recorded";

  return detail.answers
    .slice(0, 2)
    .map((answer) => {
      const label = answer.field?.label || answer.fieldId;
      const value = String(answer.value ?? "");
      return `${label}: ${value.length > 30 ? `${value.slice(0, 30)}...` : value}`;
    })
    .join(" / ");
}

export default function FormResponsesPage() {
  const { formId } = useParams();

  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detailCache, setDetailCache] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!formId) return;

    setLoading(true);
    setError(null);

    try {
      const result = await listResponses(formId, page, 10, query);
      setData(result);
      if (!result.items.find((item) => item.id === selected?.id)) {
        setSelected(null);
      }
    } catch (err) {
      setError(err?.message || "Failed to load responses");
    } finally {
      setLoading(false);
    }
  }, [formId, page, query, selected?.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function openDetail(responseId) {
    if (!formId) return;

    if (detailCache[responseId]) {
      setSelected(detailCache[responseId]);
      return;
    }

    setLoadingDetail(true);
    setError(null);

    try {
      const detail = await getResponseDetail(formId, responseId);
      setDetailCache((current) => ({ ...current, [responseId]: detail }));
      setSelected(detail);
    } catch (err) {
      setError(err?.message || "Failed to load response detail");
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleExport() {
    if (!formId) return;
    setExporting(true);
    setError(null);
    try {
      await exportResponsesCsv(formId);
    } catch (err) {
      setError(err?.message || "Failed to export responses");
    } finally {
      setExporting(false);
    }
  }

  const totalPages = useMemo(() => {
    if (!data?.total || !data?.limit) return 1;
    return Math.max(Math.ceil(data.total / data.limit), 1);
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-3xl font-extrabold">Responses</div>
          <div className="mt-1 text-sm text-black/60">
            Search through submissions and inspect the answer payload for each one.
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={handleExport}
            disabled={exporting || !data?.total}
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </Button>
          <Link to={`/forms/${formId}`}>
            <Button variant="secondary">Back to builder</Button>
          </Link>
          <Link to={`/analytics?formId=${formId}`}>
            <Button variant="secondary">Open analytics</Button>
          </Link>
        </div>
      </div>

      {error ? (
        <Card
          className="p-4 border-[2px] border-black bg-[#fff1f1]"
          role="alert"
          aria-atomic="true"
        >
          <div className="font-bold">Something went wrong</div>
          <div className="mt-1 text-sm text-black/70">{error}</div>
        </Card>
      ) : null}

      <Card className="p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <div className="mb-1 text-xs font-semibold">Search responses</div>
            <Input
              placeholder="Search by answer text..."
              value={query}
              onChange={(event) => {
                setPage(1);
                setQuery(event.target.value);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="outline">{data?.total ?? 0} total</Badge>
            <Button variant="secondary" onClick={load}>
              Refresh
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Submission list</div>
                <div className="text-xs text-black/60">
                  Page {page} of {totalPages}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(current - 1, 1))}
                >
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(current + 1, totalPages))
                  }
                >
                  Next
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {loading ? (
                <div className="text-sm text-black/60">Loading...</div>
              ) : !data?.items?.length ? (
                <div className="text-sm text-black/60">No responses found.</div>
              ) : (
                data.items.map((item) => {
                  const isSelected = selected?.id === item.id;
                  const cached = detailCache[item.id];

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openDetail(item.id)}
                      className={
                        "w-full rounded-2xl border px-4 py-3 text-left transition " +
                        (isSelected
                          ? "border-black bg-[var(--lime)]"
                          : "border-black/10 bg-white hover:border-black/30")
                      }
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-extrabold">
                            Submission {item.id.slice(0, 8)}
                          </div>
                          <div className="mt-1 text-xs text-black/60">
                            {new Date(item.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <Badge tone="outline">{item.answersCount} answers</Badge>
                      </div>
                      <div className="mt-3 text-sm text-black/70">
                        {cached ? formatPreview(cached) : "Click to load preview"}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Submission detail</div>
                <div className="text-xs text-black/60">
                  Review field values and response timing.
                </div>
              </div>
              {selected ? (
                <Badge tone="outline">{formatDuration(selected.durationMs)}</Badge>
              ) : null}
            </div>

            <div className="mt-4">
              {loadingDetail ? (
                <div className="text-sm text-black/60">Loading detail...</div>
              ) : !selected ? (
                <div className="text-sm text-black/60">
                  Select a response from the list to inspect it.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-black/10 bg-white p-4 text-sm">
                    <div className="font-semibold">Submitted</div>
                    <div className="mt-1 text-black/60">
                      {new Date(selected.createdAt).toLocaleString()}
                    </div>
                  </div>

                  {selected.answers.map((answer) => (
                    <div
                      key={answer.id}
                      className="rounded-2xl border border-black/10 bg-white p-4"
                    >
                      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-black/50">
                        {answer.field?.type || "Field"}
                      </div>
                      <div className="mt-2 font-extrabold">
                        {answer.field?.label || answer.fieldId}
                      </div>
                      <div className="mt-2 text-sm text-black/70">
                        {String(answer.value ?? "")}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
