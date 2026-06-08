// src/pages/Dashboard.jsx
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = useMemo(() => {
    const email = user?.email || "U";
    return email.slice(0, 2).toUpperCase();
  }, [user?.email]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-3xl font-extrabold">Dashboard</div>
          <div className="text-sm text-black/60 mt-1">
            Quick overview of your workspace.
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => navigate("/forms")}>
            Go to forms
          </Button>
          <Button variant="danger" onClick={logout}>
            Logout
          </Button>
        </div>
      </div>

      {/* Top cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Account */}
        <Card className="lg:col-span-7 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-extrabold">Account</div>
              <div className="text-xs text-black/60">
                You’re signed in and ready to build.
              </div>
            </div>
            <Badge tone="lime">Active</Badge>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-black text-white grid place-items-center font-black">
              {initials}
            </div>

            <div>
              <div className="text-sm text-black/60">Signed in as</div>
              <div className="text-lg font-extrabold leading-tight">
                {user?.email || "Unknown"}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => navigate("/forms")}>
              Create / edit forms
            </Button>
            <Button variant="ghost" onClick={() => navigate("/analytics")}>
              View analytics (soon)
            </Button>
          </div>
        </Card>

        {/* Next up */}
        <Card className="lg:col-span-5 p-6">
          <div className="text-sm font-extrabold">Next up</div>
          <div className="text-xs text-black/60">
            Recommended step to keep momentum.
          </div>

          <div className="mt-4 p-4 rounded-2xl border border-black">
            <div className="flex items-center justify-between gap-3">
              <div className="font-extrabold">Form Builder polish</div>
              <Badge tone="outline">UI</Badge>
            </div>
            <div className="text-sm text-black/60 mt-1">
              Upgrade the builder page to match the premium vibe (fields panel,
              preview, settings, actions).
            </div>

            <div className="mt-4">
              <Button variant="secondary" onClick={() => navigate("/forms")}>
                Open builder
              </Button>
            </div>
          </div>

          <div className="mt-4 text-xs text-black/50">
            Tip: consistent spacing + card layout makes the whole app feel “real”.
          </div>
        </Card>
      </div>

      {/* Bottom section */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-extrabold">Workspace status</div>
            <div className="text-xs text-black/60">
              You’re set up with auth + forms CRUD.
            </div>
          </div>
          <Badge tone="outline">Phase 3 UI Pass</Badge>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-black p-4">
            <div className="text-xs text-black/60">Auth</div>
            <div className="font-extrabold">Done</div>
          </div>
          <div className="rounded-2xl border border-black p-4">
            <div className="text-xs text-black/60">Forms CRUD</div>
            <div className="font-extrabold">Done</div>
          </div>
          <div className="rounded-2xl border border-black p-4">
            <div className="text-xs text-black/60">Builder UI</div>
            <div className="font-extrabold">Next</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
