import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Brand from "../components/Brand";

const field =
  "mt-1 w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand";
const label = "block text-[11px] font-semibold uppercase tracking-wider text-muted";

const ROLES = [
  { value: "donor", title: "Donor Partner", text: "Hotel, caterer, bakery or banquet hall" },
  { value: "ngo", title: "Verified NGO", text: "Community shelter, food bank or charity" },
];

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "donor",
    org_name: "",
    address: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
      } else {
        await register({
          ...form,
          org_name: form.org_name || null,
          address: form.address || null,
        });
      }
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function quickLogin(email, password) {
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fbfaf8] flex flex-col justify-center">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Column on Laptop / Desktop (Hidden on small screens) */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between pr-6">
            <div>
              <Brand className="text-3xl" />
              <p className="mt-2 text-sm text-muted">
                Hospitality surplus food routed in real-time to verified community kitchens.
              </p>

              <h2 className="mt-8 font-serif text-3xl xl:text-4xl font-bold tracking-tight text-ink leading-tight">
                No good food should go to waste while shelters need nourishment.
              </h2>
              <p className="mt-4 text-sm text-muted leading-relaxed">
                Plate2Plate automates food donations with real-time GPS tracking, secure OTP handovers, AI surplus estimation, and peer NGO-to-NGO transfers.
              </p>
            </div>

            {/* Visual Hero Card with Real Food Image */}
            <div className="mt-8 relative rounded-xl overflow-hidden border border-line shadow-md">
              <img
                src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80"
                alt="Hospitality banquet spread"
                className="h-64 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5 flex flex-col justify-end text-white">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Zero Food Waste Mission
                </span>
                <p className="font-serif text-lg font-semibold mt-1">
                  Over 300+ meals diverted from landfills across Chennai this week.
                </p>
                <div className="mt-3 flex items-center gap-4 text-xs font-mono text-gray-300">
                  <span>✓ 100% Verified NGOs</span>
                  <span>✓ Live Driver Map</span>
                  <span>✓ Handover OTP</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Column: Works on Mobile & Laptop */}
          <div className="lg:col-span-6 max-w-md mx-auto w-full">
            <div className="rounded-xl border border-line bg-white p-6 sm:p-8 shadow-xs">
              <div className="lg:hidden mb-6 text-center">
                <Brand className="text-2xl" />
                <p className="mt-1 text-xs text-muted">Surplus food, routed to NGOs that need it.</p>
              </div>

              {/* One-Tap Demo Logins */}
              <div className="rounded-lg border border-brand/30 bg-paper p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand">
                    ⚡ One-Tap Demo Logins
                  </span>
                  <span className="text-[10px] rounded bg-white px-1.5 py-0.5 text-muted border border-line">
                    Interview Mode
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Instant sign in with pre-seeded data, active pickups & reviews:
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => quickLogin("donor@demo.com", "DemoPass123!")}
                    className="rounded-md border border-brand bg-white py-2 text-xs font-bold text-brand hover:bg-brand hover:text-white transition-all shadow-xs"
                  >
                    🏨 Donor
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => quickLogin("ngo@demo.com", "DemoPass123!")}
                    className="rounded-md border border-brand bg-white py-2 text-xs font-bold text-brand hover:bg-brand hover:text-white transition-all shadow-xs"
                  >
                    🚚 NGO
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => quickLogin("admin@demo.com", "DemoPass123!")}
                    className="rounded-md border border-brand bg-white py-2 text-xs font-bold text-brand hover:bg-brand hover:text-white transition-all shadow-xs"
                  >
                    🛡️ Admin
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2 text-[11px]">
                  <span className="text-muted">Other roles:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => quickLogin("hope@demo.com", "DemoPass123!")}
                      className="text-brand hover:underline font-semibold"
                    >
                      Partner NGO (Transfers)
                    </button>
                    <span className="text-muted">·</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => quickLogin("newngo@demo.com", "DemoPass123!")}
                      className="text-accent hover:underline font-semibold"
                    >
                      Pending NGO
                    </button>
                  </div>
                </div>
              </div>

              {/* Mode Toggle Header */}
              <div className="mt-6 flex border-b border-line text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={`pb-2.5 px-2 border-b-2 transition-colors ${
                    mode === "login" ? "border-brand text-brand" : "border-transparent text-muted"
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={`pb-2.5 px-2 ml-4 border-b-2 transition-colors ${
                    mode === "register" ? "border-brand text-brand" : "border-transparent text-muted"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Login / Register Form */}
              <form onSubmit={submit} className="mt-5 space-y-4">
                {mode === "register" && (
                  <>
                    <fieldset>
                      <legend className={label}>Registering as</legend>
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        {ROLES.map((r) => (
                          <label
                            key={r.value}
                            className={`flex flex-col rounded-md border p-2.5 cursor-pointer transition-all ${
                              form.role === r.value
                                ? "border-brand bg-paper ring-1 ring-brand"
                                : "border-line bg-white hover:border-gray-300"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="role"
                                value={r.value}
                                checked={form.role === r.value}
                                onChange={set("role")}
                                className="accent-brand"
                              />
                              <span className="text-xs font-bold text-ink">{r.title}</span>
                            </div>
                            <span className="text-[10px] text-muted mt-1">{r.text}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <div>
                      <label className={label}>Full Name</label>
                      <input className={field} value={form.name} onChange={set("name")} required />
                    </div>

                    <div>
                      <label className={label}>
                        {form.role === "ngo" ? "NGO / Trust Name" : "Organisation / Hotel (optional)"}
                      </label>
                      <input
                        className={field}
                        value={form.org_name}
                        onChange={set("org_name")}
                        required={form.role === "ngo"}
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className={label}>Email Address</label>
                  <input
                    type="email"
                    className={field}
                    placeholder="name@company.com"
                    value={form.email}
                    onChange={set("email")}
                    required
                  />
                </div>

                <div>
                  <label className={label}>Password</label>
                  <input
                    type="password"
                    className={field}
                    value={form.password}
                    onChange={set("password")}
                    required
                  />
                </div>

                {error && (
                  <div className="rounded border-l-4 border-danger bg-red-50 p-2.5 text-xs text-danger">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-md bg-brand py-2.5 text-sm font-bold text-white hover:bg-brand-dark transition-all disabled:opacity-50 shadow-xs"
                >
                  {busy ? "Signing in…" : mode === "login" ? "Log In" : "Register Account"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
