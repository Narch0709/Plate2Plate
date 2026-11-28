import { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../AuthContext";
import StatusChip from "../../components/StatusChip";
import useLive from "../../hooks/useLive";
import { shortDate } from "../../lib/format";

const field =
  "mt-1 w-full rounded-[4px] border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand";
const label = "block text-[11px] font-semibold uppercase tracking-wider text-muted";

export default function Transfers() {
  const { user } = useAuth();
  const [transfers, setTransfers] = useState([]);
  const [otherNgos, setOtherNgos] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    other_ngo_id: "",
    kind: "offer", // offer or request
    item_description: "",
    quantity_servings: "",
    note: "",
  });

  const loadData = useCallback(() => {
    api("/transfers/mine").then(setTransfers).catch(() => {});
    api("/transfers/ngos").then((ngos) => {
      setOtherNgos(ngos);
      if (ngos.length > 0 && !form.other_ngo_id) {
        setForm((prev) => ({ ...prev, other_ngo_id: ngos[0].id }));
      }
    }).catch(() => {});
  }, [form.other_ngo_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useLive((msg) => {
    if (msg.type === "transfer_status") loadData();
  });

  async function createTransfer(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/transfers", {
        method: "POST",
        body: {
          other_ngo_id: Number(form.other_ngo_id),
          kind: form.kind,
          item_description: form.item_description,
          quantity_servings: Number(form.quantity_servings),
          note: form.note || null,
        },
      });
      setShowModal(false);
      setForm({
        other_ngo_id: otherNgos[0]?.id || "",
        kind: "offer",
        item_description: "",
        quantity_servings: "",
        note: "",
      });
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function act(transferId, action, body = null) {
    setBusy(true);
    setError("");
    try {
      await api(`/transfers/${transferId}/${action}`, { method: "POST", body });
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const activeTransfers = transfers.filter((t) => ["requested", "accepted", "in_transit"].includes(t.status));
  const pastTransfers = transfers.filter((t) => !["requested", "accepted", "in_transit"].includes(t.status));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold">NGO Transfers</h1>
          <p className="mt-0.5 text-sm text-muted">
            Share surplus or balance distribution across NGO partners.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="rounded-[4px] bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-dark"
        >
          + New Transfer
        </button>
      </div>

      {error && <p className="border-l-4 border-danger bg-white p-3 text-sm text-danger">{error}</p>}

      {/* New Transfer Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-[4px] border border-line bg-white p-5 shadow-lg">
            <h3 className="font-serif text-lg font-semibold">Initiate NGO Transfer</h3>
            <p className="mt-1 text-xs text-muted">
              Coordinate food transfers directly between verified partner organisations.
            </p>

            <form onSubmit={createTransfer} className="mt-4 space-y-3.5">
              <div>
                <label className={label}>Transfer Type</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, kind: "offer" })}
                    className={`rounded-[4px] border p-2 text-xs font-semibold ${
                      form.kind === "offer" ? "border-brand bg-paper text-brand" : "border-line text-muted"
                    }`}
                  >
                    🤝 Offer Surplus Food
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, kind: "request" })}
                    className={`rounded-[4px] border p-2 text-xs font-semibold ${
                      form.kind === "request" ? "border-brand bg-paper text-brand" : "border-line text-muted"
                    }`}
                  >
                    🤲 Request Food Support
                  </button>
                </div>
              </div>

              <div>
                <label className={label}>Partner NGO</label>
                <select
                  className={field}
                  value={form.other_ngo_id}
                  onChange={(e) => setForm({ ...form, other_ngo_id: e.target.value })}
                  required
                >
                  {otherNgos.map((ngo) => (
                    <option key={ngo.id} value={ngo.id}>
                      {ngo.org_name || ngo.name} ({ngo.address || "Chennai"})
                    </option>
                  ))}
                </select>
                {otherNgos.length === 0 && (
                  <p className="mt-1 text-xs text-danger">No other verified NGOs available yet.</p>
                )}
              </div>

              <div>
                <label className={label}>Food Item & Details</label>
                <input
                  className={field}
                  placeholder="e.g. 50kg basmati rice bags / 60 boxed meals"
                  value={form.item_description}
                  onChange={(e) => setForm({ ...form, item_description: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className={label}>Estimated Servings</label>
                <input
                  type="number"
                  min="1"
                  className={field}
                  placeholder="e.g. 80"
                  value={form.quantity_servings}
                  onChange={(e) => setForm({ ...form, quantity_servings: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className={label}>Note (Optional)</label>
                <textarea
                  className={field}
                  rows={2}
                  placeholder="e.g. Excess stock from morning distribution, pick up before 7pm"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </div>

              <div className="mt-5 flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-[4px] border border-line px-3 py-1.5 text-xs font-semibold text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || otherNgos.length === 0}
                  className="rounded-[4px] bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
                >
                  {busy ? "Submitting…" : "Send Proposal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Active Transfers */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Active Transfers</h2>
        {activeTransfers.length === 0 ? (
          <div className="mt-2 rounded-[4px] border border-line bg-white p-6 text-center text-sm text-muted">
            No active transfers right now. Click "+ New Transfer" to offer or request food from partner NGOs.
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeTransfers.map((t) => {
              const iInitiated = t.initiated_by_id === user.id;
              const isSupplier = t.from_ngo_id === user.id;
              const isReceiver = t.to_ngo_id === user.id;
              const otherParty = isSupplier ? t.to_ngo : t.from_ngo;

              return (
                <div key={t.id} className="rounded-lg border border-line bg-white p-4 shadow-xs flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-brand">
                          {isSupplier ? "Offering to" : "Receiving from"} {otherParty?.org_name || otherParty?.name}
                        </span>
                        {iInitiated && (
                          <span className="rounded bg-paper px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                            You initiated
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-serif text-base font-semibold text-ink">{t.item_description}</h3>
                      <p className="mt-0.5 text-xs text-muted">🍽️ {t.quantity_servings} servings</p>
                      {t.note && <p className="mt-1 text-xs italic text-muted">"{t.note}"</p>}
                    </div>
                    <StatusChip status={t.status} />
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    {/* Respond if requested and other party initiated */}
                    {t.status === "requested" && !iInitiated && (
                      <>
                        <button
                          onClick={() => act(t.id, "respond", { accept: true })}
                          disabled={busy}
                          className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
                        >
                          Accept Transfer
                        </button>
                        <button
                          onClick={() => act(t.id, "respond", { accept: false })}
                          disabled={busy}
                          className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-danger hover:bg-red-50"
                        >
                          Decline
                        </button>
                      </>
                    )}

                    {/* Dispatch if accepted and I am supplier */}
                    {t.status === "accepted" && isSupplier && (
                      <button
                        onClick={() => act(t.id, "dispatch")}
                        disabled={busy}
                        className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
                      >
                        🚚 Mark Dispatched (On the Way)
                      </button>
                    )}

                    {/* Receive if in_transit and I am receiver */}
                    {t.status === "in_transit" && isReceiver && (
                      <button
                        onClick={() => act(t.id, "receive")}
                        disabled={busy}
                        className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
                      >
                        ✓ Confirm Delivery Received
                      </button>
                    )}

                    {/* Waiting message */}
                    {t.status === "requested" && iInitiated && (
                      <span className="text-xs text-muted">Waiting for partner NGO to accept…</span>
                    )}
                    {t.status === "accepted" && isReceiver && (
                      <span className="text-xs text-muted">Waiting for partner NGO to dispatch food…</span>
                    )}

                    {/* Cancel button if initiated by me */}
                    {["requested", "accepted"].includes(t.status) && iInitiated && (
                      <button
                        onClick={() => act(t.id, "cancel")}
                        disabled={busy}
                        className="ml-auto text-xs font-semibold text-danger hover:underline"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Past Transfers */}
      {pastTransfers.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Completed & Past Transfers</h2>
          <ul className="mt-2 divide-y divide-line rounded-[4px] border border-line bg-white">
            {pastTransfers.map((t) => (
              <li key={t.id} className="flex items-center justify-between p-3">
                <div>
                  <p className="text-sm font-medium">{t.item_description}</p>
                  <p className="text-xs text-muted">
                    {t.quantity_servings} servings · {shortDate(t.created_at)}
                  </p>
                </div>
                <StatusChip status={t.status} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
