import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2, HandHeart, ShieldCheck } from "lucide-react";
import Icon from "../components/Icon";
import Brand from "../components/Brand";
import { useAuth } from "../auth/session";

const roles = [
  ["donor", "Food donor", Building2],
  ["ngo", "NGO", HandHeart],
];

function Field({ label, ...props }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input className="mt-1.5 block w-full rounded-md border border-line bg-white px-3 py-2.5 text-base font-normal" {...props} />
    </label>
  );
}

export default function Login() {
  const { login, register, user, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const role = params.get("role");
  const joining = roles.some(([id]) => id === role);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (loading) return <p role="status" className="p-6">Checking your session...</p>;
  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      const password = fields.get("password");
      if (joining) {
        const name = fields.get("name").trim();
        const org = fields.get("organisation").trim();
        if (name.length < 2) throw new Error("Enter at least two characters for your name.");
        if (role === "ngo" && !org) throw new Error("Enter your NGO name.");
        await register({ role, name, email: email.trim(), password, org_name: org || null, address: null });
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-art">
        <Link to="/"><Brand/></Link>
        <h2>Good food.<br/>Right place.<br/>Right time.</h2>
      </aside>
      <section className="auth-panel">
        <Link className="inline-flex items-center gap-2 font-semibold text-sm" to="/"><Icon glyph={ArrowLeft} /> Back to Plate2Plate</Link>
        <h1 className="mt-8 text-4xl font-semibold">{joining ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-muted">{joining ? "Already registered?" : "New to Plate2Plate?"}{" "}
          <Link className="font-semibold underline text-brand" onClick={() => setError("")} to={joining ? "/login" : "/login?role=donor"}>
            {joining ? "Log in" : "Create an account"}
          </Link>
        </p>
        <form onSubmit={submit} className="mt-7" aria-busy={busy}>
          <fieldset disabled={busy} className="space-y-4">
            {joining && <>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Account type</legend>
                <div className="grid grid-cols-2 gap-3">
                  {roles.map(([value, title, glyph]) => (
                    <label key={value} className="flex items-center gap-2 cursor-pointer rounded-md border border-line p-3 text-sm font-semibold has-checked:border-brand has-checked:bg-lavender focus-within:ring-2">
                      <input type="radio" className="sr-only" name="role" value={value} checked={value === role}
                        onChange={() => { setParams({ role: value }, { replace: true }); setError(""); }} />
                      <Icon glyph={glyph} />{title}
                    </label>
                  ))}
                </div>
              </fieldset>
              {role === "ngo" && <p className="text-sm"><Icon glyph={ShieldCheck} /> An administrator must approve your NGO before you can claim food.</p>}
              <Field name="name" label="Full name" autoComplete="name" required minLength={2} maxLength={100} />
              <Field name="organisation" label={role === "ngo" ? "NGO name" : "Organisation (optional)"} autoComplete="organization" required={role === "ngo"} />
            </>}
            <Field label="Email address" type="email" name="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
            <Field label={joining ? "Password (8 to 128 characters)" : "Password"} type="password" name="password"
              autoComplete={joining ? "new-password" : "current-password"} required minLength={joining ? 8 : undefined} maxLength={joining ? 128 : undefined} />
            {error && <p className="text-danger text-sm" role="alert">{error}</p>}
            <button className="flex w-full items-center justify-center gap-2 rounded-md bg-brand px-4 py-3 text-white font-semibold hover:bg-brand-dark disabled:opacity-60">
              {busy ? "Please wait..." : joining ? "Create account" : "Log in"} <Icon glyph={ArrowRight} />
            </button>
          </fieldset>
        </form>
        {import.meta.env.DEV && !joining && (
          <label className="block mt-8 text-sm">Local demo account
            <select className="block mt-2 w-full border border-line p-2" value="" onChange={e => setEmail(e.target.value)}>
              <option disabled value="">Choose an email and enter the demo password</option>
              {["donor", "ngo", "admin", "hope", "newngo"].map(name => <option key={name}>{name}@demo.com</option>)}
            </select>
          </label>
        )}
      </section>
    </main>
  );
}
