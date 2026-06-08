import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";

function NavItem({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `block rounded-2xl px-4 py-3 font-semibold transition ${
          isActive ? "bg-black text-white" : "hover:bg-black/5"
        }`
      }
    >
      {children}
    </NavLink>
  );
}

export default function AppLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <div className="min-h-screen px-6 py-6">
      <div className="mx-auto mb-6 flex max-w-6xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-black font-black text-white">
            FF
          </div>
          <div>
            <div className="font-extrabold leading-tight">FormFlow</div>
            <div className="text-xs text-black/60">
              Build forms that feel premium.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge tone="lime">Builder + Analytics</Badge>
          <Button variant="secondary" onClick={() => navigate("/settings")}>
            Webhooks
          </Button>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-12 gap-6">
        <Card className="col-span-12 p-4 md:col-span-3">
          <div className="mb-4">
            <div className="text-sm font-extrabold">Workspace</div>
            <div className="text-xs text-black/60">
              Manage forms, analytics, and deliveries
            </div>
          </div>

          <div className="space-y-2">
            <NavItem to="/dashboard">Dashboard</NavItem>
            <NavItem to="/forms">Forms</NavItem>
            <NavItem to="/analytics">Analytics</NavItem>
            <NavItem to="/settings">Settings</NavItem>
          </div>

          <div className="mt-6 border-t border-black/10 pt-4">
            <Button
              variant="danger"
              className="w-full justify-start"
              onClick={logout}
            >
              Log out
            </Button>
          </div>
        </Card>

        <Card className="col-span-12 p-6 md:col-span-9">
          <Outlet />
        </Card>
      </div>
    </div>
  );
}
