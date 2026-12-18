import Brand from "./Brand";
import { RefreshCw, ShieldCheck } from "lucide-react";
import Icon from "./Icon";
import { useAuth } from "../auth/session";

export default function PendingApproval() {
  const { user, logout } = useAuth();
  return (
    <main className="pending"><div className="mb-10"><Brand/></div>
      <Icon glyph={ShieldCheck} size={42} />
      <h1 className="mt-4 text-4xl font-semibold">NGO approval pending</h1>
      <p className="my-5">You're signed in as {user.org_name || user.name}. An administrator needs to approve this account before your team can claim food or arrange transfers.</p>
      <button className="rounded-md bg-brand px-4 py-3 font-semibold text-white" onClick={() => window.location.reload()}>
        <Icon glyph={RefreshCw} /> Check approval
      </button>
      <button className="ml-4 underline" onClick={logout}>Log out</button>
    </main>
  );
}
