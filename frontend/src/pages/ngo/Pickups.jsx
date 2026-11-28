import { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import LiveMap from "../../components/LiveMap";
import StatusChip from "../../components/StatusChip";
import Timeline from "../../components/Timeline";
import useLive from "../../hooks/useLive";
import useShareLocation from "../../hooks/useShareLocation";
import { shortDate } from "../../lib/format";
import { getFoodImage } from "../../lib/images";

const label = "block text-[11px] font-semibold uppercase tracking-wider text-muted";

function PickupCard({ claim, onChange }) {
  const l = claim.listing;
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(false);

  const { position } = useShareLocation({
    claimId: claim.id,
    enabled: l.status === "in_transit",
    demo,
    latitude: l.latitude,
    longitude: l.longitude,
  });

  const hasPickup = l.latitude != null && l.longitude != null;
  const imgUrl = getFoodImage(l.food_type, l.image_url);

  async function act(path, body) {
    setBusy(true);
    setError("");
    try {
      await api(`/claims/${claim.id}/${path}`, { method: "POST", body });
      setOtp("");
      onChange();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function cancelClaim() {
    if (window.confirm("Cancel this pickup? The food goes back to other NGOs.")) act("cancel");
  }

  const primary =
    "rounded-md bg-brand px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-brand-dark transition-colors disabled:opacity-60 shadow-xs";

  return (
    <div className="flex flex-col rounded-lg border border-line bg-white shadow-xs overflow-hidden">
      {/* Top Image Banner */}
      <div className="relative h-40 w-full bg-paper overflow-hidden">
        <img src={imgUrl} alt={l.title} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        <div className="absolute top-3 left-3">
          <span className="rounded-full bg-black/60 backdrop-blur-sm px-2.5 py-0.8 text-[11px] font-semibold text-white">
            {l.food_type}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <StatusChip status={l.status} />
        </div>

        <div className="absolute bottom-2.5 left-3 text-white">
          <span className="text-xs font-semibold">
            Donor: {l.donor?.org_name || l.donor?.name}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <h3 className="font-serif text-base sm:text-lg font-bold text-ink leading-snug">
            {l.title}
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-brand">
            🍽️ {l.quantity_servings} Servings
          </p>
          <p className="mt-1 text-xs text-muted flex items-start gap-1">
            <span>📍</span>
            <span>{l.address}</span>
          </p>

          <div className="mt-4 border-t border-line pt-4">
            <Timeline status={l.status} />
          </div>

          {error && (
            <p className="mt-3 rounded border-l-4 border-danger bg-red-50 px-3 py-2 text-xs text-danger">
              {error}
            </p>
          )}

          {/* Action Stages */}
          <div className="mt-4 space-y-3.5 border-t border-line pt-4">
            {l.status === "claimed" && (
              <div className="space-y-2">
                <p className="text-xs text-muted">
                  You claimed this food. Ready to send a volunteer or vehicle?
                </p>
                <button onClick={() => act("start")} disabled={busy} className={primary}>
                  🚀 Start Pickup Journey
                </button>
              </div>
            )}

            {l.status === "in_transit" && (
              <>
                <div className="rounded-md bg-paper p-3 border border-line text-xs space-y-1">
                  <span className="font-semibold text-brand">📡 Live Tracking Active</span>
                  <p className="text-muted">
                    Your GPS coordinates are being shared in real-time with the donor.
                  </p>
                </div>

                {hasPickup && (
                  <div className="space-y-2">
                    <LiveMap
                      pickup={{ latitude: l.latitude, longitude: l.longitude }}
                      driver={position}
                    />
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${l.latitude},${l.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand underline"
                    >
                      <span>🗺️ Open Driving Directions in Google Maps</span>
                    </a>
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={demo}
                    onChange={(e) => setDemo(e.target.checked)}
                    className="accent-brand"
                  />
                  <span>Demo Mode: Simulate automated volunteer driving on map</span>
                </label>

                {/* Handover OTP Verification */}
                <div className="rounded-md border border-brand bg-paper p-3.5 space-y-2">
                  <label className={label}>Enter Handover Code from Donor</label>
                  <p className="text-[11px] text-muted">
                    Ask the donor for their 6-digit handover code upon arrival.
                  </p>
                  <div className="flex gap-2">
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      className="w-full rounded-md border border-line bg-white px-3 py-2 font-mono text-lg font-bold tracking-[0.25em] outline-none focus:border-brand"
                    />
                    <button
                      onClick={() => act("verify-pickup", { otp })}
                      disabled={busy || otp.length !== 6}
                      className={primary}
                    >
                      Verify
                    </button>
                  </div>
                </div>
              </>
            )}

            {l.status === "picked_up" && (
              <div className="rounded-md bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
                <span className="text-xs font-bold text-emerald-800">
                  ✓ Food collected! In transit to shelter.
                </span>
                <p className="text-[11px] text-muted">
                  Confirm when the food is safely delivered and distributed.
                </p>
                <button onClick={() => act("deliver")} disabled={busy} className={primary}>
                  ✓ Confirm Delivery Completed
                </button>
              </div>
            )}

            {["claimed", "in_transit"].includes(l.status) && (
              <div className="pt-2 flex justify-end">
                <button
                  onClick={cancelClaim}
                  disabled={busy}
                  className="text-xs font-semibold text-danger hover:underline"
                >
                  Cancel Pickup
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Pickups() {
  const [claims, setClaims] = useState(null);
  const [error, setError] = useState("");
  const [ratingClaim, setRatingClaim] = useState(null);
  const [stars, setStars] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingMsg, setRatingMsg] = useState("");

  const load = useCallback(() => {
    api("/claims/mine")
      .then(setClaims)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLive((msg) => {
    if (msg.type === "listing_status") load();
  });

  async function submitRating(e) {
    e.preventDefault();
    if (!ratingClaim) return;
    setRatingBusy(true);
    try {
      await api("/ratings", {
        method: "POST",
        body: {
          to_user_id: ratingClaim.listing.donor_id,
          claim_id: ratingClaim.id,
          stars,
          feedback: feedback || null,
        },
      });
      setRatingMsg("Review submitted! Thank you for supporting the donor trust score.");
      setRatingClaim(null);
      setFeedback("");
    } catch (err) {
      alert(err.message);
    } finally {
      setRatingBusy(false);
    }
  }

  const active = claims?.filter((c) => c.status === "active") ?? [];
  const past = claims?.filter((c) => c.status !== "active") ?? [];

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">My Food Pickups</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Active dispatches, driver live telemetry, and handover verification codes.
        </p>
      </div>

      {error && <p className="rounded border-l-4 border-danger bg-red-50 p-3 text-xs text-danger">{error}</p>}
      {claims === null && !error && <p className="text-sm text-muted">Loading your pickups…</p>}

      {claims && active.length === 0 && (
        <div className="rounded-lg border border-line bg-white p-8 text-center">
          <span className="text-4xl">🚚</span>
          <p className="mt-2 text-sm font-semibold text-ink">No active pickups right now</p>
          <p className="text-xs text-muted mt-1">Claim available food donations from the Available tab.</p>
        </div>
      )}

      {/* Active Pickups Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {active.map((c) => (
          <PickupCard key={c.id} claim={c} onChange={load} />
        ))}
      </div>

      {/* Past Completed Pickups */}
      {past.length > 0 && (
        <div className="pt-6 border-t border-line space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Past Completed Pickups</h2>
          {ratingMsg && (
            <p className="rounded bg-emerald-50 border border-emerald-200 p-2.5 text-xs font-semibold text-emerald-800">
              {ratingMsg}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {past.map((c) => {
              const imgUrl = getFoodImage(c.listing.food_type, c.listing.image_url);

              return (
                <div key={c.id} className="flex gap-3 rounded-lg border border-line bg-white p-3 shadow-xs">
                  <img
                    src={imgUrl}
                    alt={c.listing.title}
                    className="h-16 w-16 rounded object-cover shrink-0 bg-paper"
                  />
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-medium text-xs text-ink line-clamp-1">{c.listing.title}</h4>
                      <p className="text-[11px] text-muted">
                        {shortDate(c.claimed_at)} · {c.listing.donor?.org_name || c.listing.donor?.name}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <StatusChip status={c.status === "cancelled" ? "cancelled" : c.listing.status} />
                      {c.status === "completed" && (
                        <button
                          onClick={() => {
                            setRatingClaim(c);
                            setStars(5);
                            setFeedback("");
                          }}
                          className="text-[11px] font-semibold text-brand hover:underline"
                        >
                          ⭐ Rate Donor
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {ratingClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-lg border border-line bg-white p-5 shadow-xl">
            <h3 className="font-serif text-base font-bold text-ink">Rate Donor Handover</h3>
            <p className="mt-1 text-xs text-muted">
              Rate {ratingClaim.listing.donor?.org_name || ratingClaim.listing.donor?.name} for "{ratingClaim.listing.title}".
            </p>

            <form onSubmit={submitRating} className="mt-4 space-y-3.5">
              <div>
                <label className={label}>Rating</label>
                <div className="mt-1 flex gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setStars(s)}
                      className={`text-2xl transition-transform hover:scale-110 ${
                        s <= stars ? "text-amber-400" : "text-gray-200"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={label}>Feedback (optional)</label>
                <textarea
                  className="mt-1 w-full rounded border border-line p-2 text-xs outline-none focus:border-brand"
                  rows={2}
                  placeholder="Food packaging quality, temperature, handover punctuality…"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => setRatingClaim(null)}
                  className="rounded border border-line px-3 py-1.5 text-xs text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={ratingBusy}
                  className="rounded bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
                >
                  {ratingBusy ? "Submitting…" : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
