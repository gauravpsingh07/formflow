import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { getFormAnalytics, listForms } from "../lib/forms.api";

function StatCard({ label, value, hint }) {
  return (
    <Card className="p-5">
      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-black/50">
        {label}
      </div>
      <div className="mt-3 text-3xl font-extrabold">{value}</div>
      {hint ? <div className="mt-2 text-sm text-black/60">{hint}</div> : null}
    </Card>
  );
}

function BarChart({ data }) {
  const max = Math.max(...data.map((point) => point.count), 1);
  const total = data.reduce((sum, point) => sum + point.count, 0);
  const peak = data.reduce(
    (highest, point) => (point.count > highest.count ? point : highest),
    data[0] ?? { date: "", count: 0 }
  );
  const summary = data.length
    ? `${total} submissions across ${data.length} days. Highest daily count: ${peak.count} on ${peak.date}. Daily totals: ${data
        .map((point) => `${point.date}: ${point.count}`)
        .join(", ")}.`
    : "No submission data is available for this period.";

  return (
    <figure
      className="mt-4"
      aria-label="Submissions over time"
      aria-describedby="submissions-chart-summary"
    >
      <div
        className="grid grid-cols-7 gap-2 md:grid-cols-14"
        aria-hidden="true"
      >
        {data.map((point) => (
          <div key={point.date} className="flex flex-col items-center gap-2">
            <div className="flex h-40 w-full items-end rounded-2xl border border-black/10 bg-white px-1 py-2">
              <div
                className="w-full rounded-xl bg-black"
                style={{
                  height: `${Math.max((point.count / max) * 100, point.count ? 10 : 2)}%`,
                }}
                title={`${point.date}: ${point.count}`}
              />
            </div>
            <div className="text-[11px] text-black/50">
              {point.date.slice(5).replace("-", "/")}
            </div>
          </div>
        ))}
      </div>
      <figcaption id="submissions-chart-summary" className="sr-only">
        {summary}
      </figcaption>
    </figure>
  );
}

export default function Analytics() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [forms, setForms] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [days, setDays] = useState(Number(searchParams.get("days") || 14));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const selectedFormId = searchParams.get("formId") || "";

  useEffect(() => {
    async function loadForms() {
      try {
        const items = await listForms();
        setForms(items);

        if (!selectedFormId && items[0]?.id) {
          setSearchParams({ formId: items[0].id, days: String(days) });
        }
      } catch (err) {
        setError(err?.message || "Failed to load forms");
      }
    }

    loadForms();
  }, [days, selectedFormId, setSearchParams]);

  useEffect(() => {
    async function loadAnalytics() {
      if (!selectedFormId) return;

      setLoading(true);
      setError(null);

      try {
        const data = await getFormAnalytics(selectedFormId, days);
        setAnalytics(data);
      } catch (err) {
        setError(err?.message || "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, [selectedFormId, days]);

  const selectedForm = useMemo(
    () => forms.find((form) => form.id === selectedFormId) ?? null,
    [forms, selectedFormId]
  );

  function handleFormChange(event) {
    setSearchParams({
      formId: event.target.value,
      days: String(days),
    });
  }

  function handleDaysChange(nextDays) {
    setDays(nextDays);
    setSearchParams({
      formId: selectedFormId,
      days: String(nextDays),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-3xl font-extrabold">Analytics</div>
          <div className="mt-1 text-sm text-black/60">
            Submission trends, completion coverage, and field-level performance.
          </div>
        </div>

        {selectedForm ? (
          <Link to={`/forms/${selectedForm.id}`}>
            <Button variant="secondary">Back to builder</Button>
          </Link>
        ) : null}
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
            <div className="text-sm font-extrabold">Choose a form</div>
            <div className="mt-2">
              <select
                value={selectedFormId}
                onChange={handleFormChange}
                className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-black/20"
              >
                {forms.map((form) => (
                  <option key={form.id} value={form.id}>
                    {form.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[14, 30, 60].map((option) => (
              <Button
                key={option}
                variant={days === option ? "primary" : "secondary"}
                onClick={() => handleDaysChange(option)}
              >
                {option} days
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-sm text-black/60">Loading analytics...</Card>
      ) : analytics ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total responses"
              value={analytics.summary.totalResponses}
              hint={`${analytics.summary.responsesInRange} in the selected range`}
            />
            <StatCard
              label="Completion"
              value={`${analytics.summary.completionRatePercent}%`}
              hint="Based on required-field coverage per submission"
            />
            <StatCard
              label="Avg answers"
              value={analytics.summary.averageAnswersPerResponse}
              hint={`${analytics.summary.totalFields} fields on this form`}
            />
            <StatCard
              label="Avg time"
              value={
                analytics.summary.averageCompletionTimeSeconds == null
                  ? "N/A"
                  : `${analytics.summary.averageCompletionTimeSeconds}s`
              }
              hint="Tracked when the public form is opened then submitted"
            />
          </div>

          <Card className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Submissions over time</div>
                <div className="text-xs text-black/60">
                  {analytics.form.title} / {analytics.form.status}
                </div>
              </div>
              <Badge tone={analytics.form.status === "PUBLISHED" ? "lime" : "outline"}>
                {analytics.form.status}
              </Badge>
            </div>
            <BarChart data={analytics.submissionsOverTime} />
          </Card>

          <Card className="p-6">
            <div className="text-sm font-extrabold">Field performance</div>
            <div className="mt-1 text-xs text-black/60">
              Identify which questions are answered most often and what values are common.
            </div>

            <div className="mt-4 space-y-3">
              {analytics.fieldSummary.map((field) => (
                <div
                  key={field.fieldId}
                  className="rounded-2xl border border-black/10 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-extrabold">{field.label}</div>
                      <div className="mt-1 text-xs text-black/60">
                        {field.type} / {field.responseCount} responses /{" "}
                        {field.completionRatePercent}% completion
                      </div>
                    </div>
                    {field.required ? <Badge tone="lime">Required</Badge> : null}
                  </div>

                  {field.topValues?.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {field.topValues.map((value) => (
                        <Badge key={`${field.fieldId}-${value.value}`} tone="outline">
                          {value.value} ({value.count})
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 text-sm text-black/50">
                      No common option values yet.
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </>
      ) : (
        <Card className="p-8 text-sm text-black/60">
          Select a form to view analytics.
        </Card>
      )}
    </div>
  );
}
