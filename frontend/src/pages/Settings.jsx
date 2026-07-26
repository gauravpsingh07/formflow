import { useEffect, useState } from "react";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import {
  createWebhook,
  deleteWebhook,
  listWebhookDeliveries,
  listWebhooks,
  testWebhook,
  updateWebhook,
} from "../lib/webhooks.api";

const EVENTS = [
  "response.created",
  "form.published",
  "form.unpublished",
];

export default function Settings() {
  const [items, setItems] = useState([]);
  const [deliveries, setDeliveries] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [events, setEvents] = useState([...EVENTS]);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await listWebhooks();
      setItems(data);
    } catch (err) {
      setError(err?.message || "Failed to load webhooks");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCreate() {
    setError(null);
    try {
      await createWebhook({
        url,
        secret,
        events,
      });
      setUrl("");
      setSecret("");
      setEvents([...EVENTS]);
      await refresh();
    } catch (err) {
      setError(err?.message || "Failed to create webhook");
    }
  }

  async function handleToggle(id, enabled) {
    try {
      const updated = await updateWebhook(id, { enabled: !enabled });
      setItems((current) =>
        current.map((item) => (item.id === id ? updated : item))
      );
    } catch (err) {
      setError(err?.message || "Failed to update webhook");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this webhook?")) return;

    try {
      await deleteWebhook(id);
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err?.message || "Failed to delete webhook");
    }
  }

  async function handleTest(id) {
    try {
      await testWebhook(id);
      if (expandedId === id) {
        const data = await listWebhookDeliveries(id);
        setDeliveries((current) => ({ ...current, [id]: data }));
      }
    } catch (err) {
      setError(err?.message || "Test delivery failed");
    }
  }

  async function toggleDeliveries(id) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }

    try {
      const data = await listWebhookDeliveries(id);
      setDeliveries((current) => ({ ...current, [id]: data }));
      setExpandedId(id);
    } catch (err) {
      setError(err?.message || "Failed to load deliveries");
    }
  }

  function toggleEvent(eventName) {
    setEvents((current) =>
      current.includes(eventName)
        ? current.filter((item) => item !== eventName)
        : [...current, eventName]
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="text-3xl font-extrabold">Settings</div>
        <div className="mt-1 text-sm text-black/60">
          Manage signed webhooks and inspect delivery history.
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

      <Card className="p-6">
        <div className="text-sm font-extrabold">Create webhook</div>
        <div className="mt-1 text-xs text-black/60">
          Deliver signed events to another system whenever a form changes or receives a response.
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <div className="mb-1 text-xs font-semibold">Endpoint URL</div>
            <Input value={url} onChange={(event) => setUrl(event.target.value)} />
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold">Signing secret</div>
            <Input
              type="password"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {EVENTS.map((eventName) => (
            <button
              key={eventName}
              type="button"
              onClick={() => toggleEvent(eventName)}
              className={
                "rounded-full border px-3 py-2 text-sm font-semibold transition " +
                (events.includes(eventName)
                  ? "border-black bg-[var(--lime)]"
                  : "border-black/20 bg-white hover:border-black/40")
              }
            >
              {eventName}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <Button
            variant="primary"
            onClick={handleCreate}
            disabled={!url.trim() || !secret.trim() || !events.length}
          >
            Create webhook
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-extrabold">Webhook endpoints</div>
            <div className="mt-1 text-xs text-black/60">
              Recent endpoints and their last 25 delivery attempts.
            </div>
          </div>
          <Badge tone="outline">{items.length} endpoints</Badge>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="text-sm text-black/60">Loading...</div>
          ) : !items.length ? (
            <div className="text-sm text-black/60">No webhooks yet.</div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-black/10 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-extrabold break-all">{item.url}</div>
                    <div className="mt-1 text-xs text-black/60">
                      {item.secretPreview} • {item.events.join(", ")}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge tone={item.enabled ? "lime" : "outline"}>
                      {item.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                    <Button variant="secondary" onClick={() => handleToggle(item.id, item.enabled)}>
                      {item.enabled ? "Disable" : "Enable"}
                    </Button>
                    <Button variant="secondary" onClick={() => handleTest(item.id)}>
                      Send test
                    </Button>
                    <Button variant="secondary" onClick={() => toggleDeliveries(item.id)}>
                      {expandedId === item.id ? "Hide logs" : "View logs"}
                    </Button>
                    <Button variant="danger" onClick={() => handleDelete(item.id)}>
                      Delete
                    </Button>
                  </div>
                </div>

                {expandedId === item.id ? (
                  <div className="mt-4 space-y-2">
                    {(deliveries[item.id] || []).map((delivery) => (
                      <div
                        key={delivery.id}
                        className="rounded-2xl border border-black/10 bg-[#f7f4ec] p-3 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-semibold">{delivery.event}</div>
                          <Badge
                            tone={delivery.status === "SUCCESS" ? "lime" : "outline"}
                          >
                            {delivery.status}
                          </Badge>
                        </div>
                        <div className="mt-1 text-black/60">
                          Attempt {delivery.attempt}
                          {delivery.statusCode ? ` • HTTP ${delivery.statusCode}` : ""}
                          {delivery.lastError ? ` • ${delivery.lastError}` : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
