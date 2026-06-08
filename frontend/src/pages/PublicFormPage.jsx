import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import Textarea from "../components/ui/Textarea";
import { getPublicForm, submitPublicForm } from "../lib/public.api";

function renderField(field, value, onChange) {
  const options = Array.isArray(field.options) ? field.options : [];

  if (["TEXT", "EMAIL", "NUMBER", "DATE"].includes(field.type)) {
    const typeMap = {
      TEXT: "text",
      EMAIL: "email",
      NUMBER: "number",
      DATE: "date",
    };

    return (
      <Input
        type={typeMap[field.type]}
        value={value || ""}
        placeholder={field.placeholder || ""}
        onChange={(event) => onChange(field.id, event.target.value)}
      />
    );
  }

  if (field.type === "TEXTAREA") {
    return (
      <Textarea
        rows={5}
        value={value || ""}
        placeholder={field.placeholder || ""}
        onChange={(event) => onChange(field.id, event.target.value)}
      />
    );
  }

  if (field.type === "SELECT") {
    return (
      <select
        value={value || ""}
        onChange={(event) => onChange(field.id, event.target.value)}
        className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-black/20"
      >
        <option value="">Select one</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === "RADIO") {
    return (
      <div className="space-y-2">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={field.id}
              checked={value === option}
              onChange={() => onChange(field.id, option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    );
  }

  if (field.type === "CHECKBOX") {
    const values = Array.isArray(value) ? value : [];

    return (
      <div className="space-y-2">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={values.includes(option)}
              onChange={(event) => {
                const next = event.target.checked
                  ? [...values, option]
                  : values.filter((item) => item !== option);
                onChange(field.id, next);
              }}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    );
  }

  return <div className="text-sm text-black/50">Unsupported field type.</div>;
}

export default function PublicFormPage() {
  const { slug } = useParams();
  const startedAtRef = useRef(new Date().toISOString());

  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      if (!slug) return;

      setLoading(true);
      setError(null);

      try {
        const data = await getPublicForm(slug);
        setForm(data);
        startedAtRef.current = new Date().toISOString();
      } catch (err) {
        setError(err?.message || "Failed to load form");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [slug]);

  const sortedFields = useMemo(
    () => [...(form?.fields || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [form]
  );

  function handleChange(fieldId, value) {
    setAnswers((current) => ({
      ...current,
      [fieldId]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!slug) return;

    setSubmitting(true);
    setError(null);

    try {
      await submitPublicForm(slug, {
        answers,
        meta: {
          startedAt: startedAtRef.current,
        },
      });
      setSuccess(true);
    } catch (err) {
      setError(err?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f3eb] px-4 py-10 text-center text-sm text-black/60">
        Loading form...
      </div>
    );
  }

  if (error && !form) {
    return (
      <div className="min-h-screen bg-[#f6f3eb] px-4 py-10">
        <Card className="mx-auto max-w-2xl p-6">
          <div className="text-xl font-extrabold">Form unavailable</div>
          <div className="mt-2 text-sm text-black/60">{error}</div>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[#f6f3eb] px-4 py-10">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <div className="text-3xl font-extrabold">Thanks for your response</div>
          <div className="mt-3 text-sm text-black/60">
            Your submission for <span className="font-semibold">{form?.title}</span> has
            been recorded.
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f3eb] px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-4">
        <Card className="p-8">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-black/50">
            Public form
          </div>
          <div className="mt-3 text-4xl font-extrabold">{form?.title}</div>
          {form?.description ? (
            <div className="mt-3 text-sm text-black/60">{form.description}</div>
          ) : null}
        </Card>

        {error ? (
          <Card className="p-4 border-[2px] border-black bg-[#fff1f1]">
            <div className="font-bold">Submission error</div>
            <div className="mt-1 text-sm text-black/70">{error}</div>
          </Card>
        ) : null}

        <Card className="p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {sortedFields.map((field) => (
              <label key={field.id} className="block">
                <div className="mb-2 font-extrabold">
                  {field.label}
                  {field.required ? <span className="text-red-500"> *</span> : null}
                </div>
                {renderField(field, answers[field.id], handleChange)}
              </label>
            ))}

            <div className="pt-2">
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit form"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
