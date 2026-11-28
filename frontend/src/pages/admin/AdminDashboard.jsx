import { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import StatusChip from "../../components/StatusChip";
import useLive from "../../hooks/useLive";
import { shortDate } from "../../lib/format";
import { getFoodImage } from "../../lib/images";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [pendingNgos, setPendingNgos] = useState([]);
  const [listings, setListings] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [activeTab, setActiveTab] = useState("approvals"); // approvals, listings, transfers, stats
  const [busyId, setBusyId] = useState(null);
  const [sweepMsg, setSweepMsg] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(() => {
    Promise.all([
      api("/admin/stats").then(setStats).catch(() => {}),
      api("/admin/ngos/pending").then(setPendingNgos).catch(() => {}),
      api("/admin/listings").then(setListings).catch(() => {}),
      api("/admin/transfers").then(setTransfers).catch(() => {}),
    ]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useLive((msg) => {
    if (["listing_status", "transfer_status"].includes(msg.type)) {
      loadData();
    }
  });

  async function approveNgo(id) {
    setBusyId(id);
    setError("");
    try {
      await api(`/admin/ngos/${id}/approve`, { method: "POST" });
      loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function rejectNgo(id) {
    if (!window.confirm("Reject this NGO application?")) return;
    setBusyId(id);
    setError("");
    try {
      await api(`/admin/ngos/${id}/reject`, { method: "POST" });
      loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function runSweep() {
    setSweepMsg("Running check…");
    try {
      const res = await api("/admin/expire-check", { method: "POST" });
      setSweepMsg(`Auto-expiry check complete: ${res.expired_count} listing(s) expired.`);
      loadData();
    } catch (e) {
      setSweepMsg(`Error: ${e.message}`);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-2xl font-semibold">Admin Operations</h1>
          <button
            onClick={runSweep}
            className="rounded-[4px] border border-line bg-paper px-3 py-1.5 text-xs font-semibold hover:border-brand hover:text-brand"
          >
            ⏱ Run Expiry Check
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">
          Platform oversight, one-tap approvals, and real-time food flow metrics.
        </p>
        {sweepMsg && <p className="mt-2 text-xs font-mono text-brand">{sweepMsg}</p>}
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </div>

      {/* High-level metrics */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[4px] border border-line bg-white p-3">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">Meals Saved</span>
            <span className="mt-1 block font-mono text-2xl font-bold text-brand">{stats.meals_saved}</span>
            <span className="text-xs text-muted">~{stats.kg_diverted} kg diverted</span>
          </div>
          <div className="rounded-[4px] border border-line bg-white p-3">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">CO₂ Avoided</span>
            <span className="mt-1 block font-mono text-2xl font-bold text-accent">{stats.co2_prevented_kg} kg</span>
            <span className="text-xs text-muted">greenhouse gas</span>
          </div>
          <div className="rounded-[4px] border border-line bg-white p-3">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">Pending NGOs</span>
            <span className="mt-1 block font-mono text-2xl font-bold text-ink">{pendingNgos.length}</span>
            <span className="text-xs text-muted">{stats.verified_ngos_count} verified</span>
          </div>
          <div className="rounded-[4px] border border-line bg-white p-3">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">Active Listings</span>
            <span className="mt-1 block font-mono text-2xl font-bold text-brand">{stats.available_listings}</span>
            <span className="text-xs text-muted">{stats.in_progress_listings} in transit</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-line text-sm font-semibold">
        <button
          onClick={() => setActiveTab("approvals")}
          className={`px-4 py-2 border-b-2 ${
            activeTab === "approvals" ? "border-brand text-brand" : "border-transparent text-muted"
          }`}
        >
          NGO Approvals ({pendingNgos.length})
        </button>
        <button
          onClick={() => setActiveTab("listings")}
          className={`px-4 py-2 border-b-2 ${
            activeTab === "listings" ? "border-brand text-brand" : "border-transparent text-muted"
          }`}
        >
          All Listings ({listings.length})
        </button>
        <button
          onClick={() => setActiveTab("transfers")}
          className={`px-4 py-2 border-b-2 ${
            activeTab === "transfers" ? "border-brand text-brand" : "border-transparent text-muted"
          }`}
        >
          NGO Transfers ({transfers.length})
        </button>
      </div>

      {/* Tab: NGO Approvals */}
      {activeTab === "approvals" && (
        <div className="space-y-3">
          {pendingNgos.length === 0 ? (
            <div className="rounded-[4px] border border-line bg-white p-6 text-center text-sm text-muted">
              All registered NGOs are approved and up to date!
            </div>
          ) : (
            pendingNgos.map((ngo) => (
              <div key={ngo.id} className="flex flex-col gap-3 rounded-[4px] border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-ink">{ngo.org_name || ngo.name}</h3>
                    <span className="rounded-[3px] bg-paper px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">
                      Pending
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    Contact: {ngo.name} · {ngo.email} · {ngo.phone || "No phone"}
                  </p>
                  <p className="mt-1 text-xs text-muted">{ngo.address || "Location unlisted"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => approveNgo(ngo.id)}
                    disabled={busyId === ngo.id}
                    className="rounded-[4px] bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
                  >
                    {busyId === ngo.id ? "Approving…" : "Approve in one tap"}
                  </button>
                  <button
                    onClick={() => rejectNgo(ngo.id)}
                    disabled={busyId === ngo.id}
                    className="rounded-[4px] border border-line px-3 py-1.5 text-xs font-semibold text-danger hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Listings */}
      {activeTab === "listings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((l) => {
            const imgUrl = getFoodImage(l.food_type, l.image_url);

            return (
              <div key={l.id} className="flex gap-3 rounded-lg border border-line bg-white p-3 shadow-xs">
                <img
                  src={imgUrl}
                  alt={l.title}
                  className="h-20 w-20 rounded-md object-cover shrink-0 bg-paper"
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="font-semibold text-xs text-ink line-clamp-1">{l.title}</h4>
                      <StatusChip status={l.status} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {l.quantity_servings} servings · {l.donor?.org_name || l.donor?.name}
                    </p>
                    <p className="text-[10px] text-muted line-clamp-1">📍 {l.address}</p>
                  </div>
                  <span className="text-[10px] font-mono text-muted">
                    {shortDate(l.created_at)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab: Transfers */}
      {activeTab === "transfers" && (
        <div className="space-y-3">
          {transfers.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted">No NGO transfers recorded yet.</p>
          ) : (
            transfers.map((t) => (
              <div key={t.id} className="rounded-[4px] border border-line bg-white p-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium text-sm">{t.item_description}</h4>
                    <p className="text-xs text-muted">
                      {t.quantity_servings} servings · From: {t.from_ngo?.org_name || t.from_ngo?.name} → To: {t.to_ngo?.org_name || t.to_ngo?.name}
                    </p>
                    {t.note && <p className="mt-1 text-xs italic text-muted">"{t.note}"</p>}
                  </div>
                  <StatusChip status={t.status} />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
