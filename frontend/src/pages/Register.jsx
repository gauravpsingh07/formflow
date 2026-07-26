import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { register } from "../features/auth/authApi";
import { useAuth } from "../auth/AuthContext";

export default function Register() {
  const nav = useNavigate();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#111]">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#111] font-black text-[#F6F5F2]">
              FF
            </div>
            <div>
              <div className="text-lg font-extrabold leading-tight">FormFlow</div>
              <div className="text-xs text-[#111]/60">Start building in minutes.</div>
            </div>
          </div>
          <Link
            className="text-sm underline decoration-2 underline-offset-4 hover:opacity-80"
            to="/login"
          >
            Login
          </Link>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border-2 border-[#111] bg-white p-8 shadow-[8px_8px_0_0_#111]">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#111] bg-[#7AF0FF] px-3 py-1 text-xs font-bold">
              Starter
              <span className="h-1.5 w-1.5 rounded-full bg-[#111]" />
              Form workspace
            </div>

            <h1 className="mt-5 text-4xl font-black leading-tight">
              Ship a real form product.
            </h1>

            <p className="mt-3 text-[#111]/70">
              Set up your workspace and start creating forms built for submissions, review, and growth.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <Feature title="Builder UI" desc="Structured editing with instant preview." />
              <Feature title="Schemas" desc="Reliable models for forms, fields, and responses." />
              <Feature title="APIs" desc="Create, publish, and manage every workflow." />
              <Feature title="Analytics" desc="See what people submit and where they drop off." />
            </div>

            <div className="mt-8 rounded-2xl border-2 border-[#111] bg-[#111] p-4 text-[#F6F5F2]">
              <div className="text-xs opacity-80">Ready to launch</div>
              <div className="mt-1 text-sm">
                Create a workspace built for polished forms, cleaner operations, and faster follow-up.
              </div>
            </div>
          </div>

          <div className="rounded-3xl border-2 border-[#111] bg-white p-8 shadow-[8px_8px_0_0_#111]">
            <h2 className="text-2xl font-black">Create account</h2>
            <p className="mt-1 text-sm text-[#111]/60">
              Make a workspace to start building forms.
            </p>

            <div className="mt-6 space-y-3">
              <label className="block">
                <div className="mb-1 text-xs font-bold">Email</div>
                <input
                  className="w-full rounded-2xl border-2 border-[#111] bg-[#F6F5F2] px-4 py-3 outline-none focus:bg-white"
                  placeholder="you@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label className="block">
                <div className="mb-1 text-xs font-bold">Password</div>
                <input
                  className="w-full rounded-2xl border-2 border-[#111] bg-[#F6F5F2] px-4 py-3 outline-none focus:bg-white"
                  placeholder="Create a secure password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>

              {err && (
                <div
                  className="rounded-2xl border-2 border-[#111] bg-[#FFD6D6] px-4 py-3 text-sm"
                  role="alert"
                  aria-atomic="true"
                >
                  {err}
                </div>
              )}

              <button
                className="w-full rounded-2xl border-2 border-[#111] bg-[#7AF0FF] px-4 py-3 font-black shadow-[4px_4px_0_0_#111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60"
                disabled={loading}
                onClick={async () => {
                  setErr("");
                  setLoading(true);
                  try {
                    await register(email, password);
                    await refreshUser();
                    nav("/dashboard");
                  } catch (e) {
                    setErr(e?.message || "Register failed");
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {loading ? "Creating..." : "Create account"}
              </button>

              <div className="text-sm">
                Already have an account?{" "}
                <Link className="font-bold underline underline-offset-4" to="/login">
                  Login
                </Link>
              </div>
            </div>

            <div className="mt-6 text-xs text-[#111]/60">
              Your workspace is where form design, response review, and publishing all come together.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ title, desc }) {
  return (
    <div className="rounded-2xl border-2 border-[#111] bg-[#F6F5F2] p-4">
      <div className="font-black">{title}</div>
      <div className="mt-1 text-sm text-[#111]/70">{desc}</div>
    </div>
  );
}
