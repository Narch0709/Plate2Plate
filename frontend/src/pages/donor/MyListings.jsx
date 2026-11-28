import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import HandoverPanel from "../../components/HandoverPanel";
import StatusChip from "../../components/StatusChip";
import useLive from "../../hooks/useLive";
import useTick from "../../hooks/useTick";
import { shortDate, timeLeft } from "../../lib/format";
import { getFoodImage } from "../../lib/images";

const ACTIVE = ["available", "claimed", "in_transit"];
const WITH_PANEL = ["claimed", "in_transit", "picked_up"];

export default function MyListings() {
  const [items, setItems] = useState(null);
  const [claims, setClaims] = useState([]);
  const [tracks, setTracks] = useState({});
  const [error, setError] = useState("");
  const [aiMatches, setAiMatches] = useState({});
  const [openAiId, setOpenAiId] = useState(null);
  useTick();

  const load = useCallback(() => {
    api("/listings/mine")
      .then(setItems)
      .catch((e) => setError(e.message));
    api("/claims/incoming")
      .then(setClaims)
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLive((msg) => {
    if (msg.type === "listing_status") load();
    if (msg.type === "location") setTracks((t) => ({ ...t, [msg.claim_id]: msg }));
  });

  const activeClaimFor = (listingId) =>
    claims.find((c) => c.listing_id === listingId && c.status === "active");

  async function cancel(id) {
    if (!window.confirm("Cancel this food donation?")) return;
    try {
      await api(`/listings/${id}/cancel`, { method: "POST" });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function toggleAiMatches(listingId) {
    if (openAiId === listingId) {
      setOpenAiId(null);
      return;
    }
    setOpenAiId(listingId);
    if (!aiMatches[listingId]) {
      try {
        const matches = await api(`/ai/match/${listingId}`);
        setAiMatches((prev) => ({ ...prev, [listingId]: matches }));
      } catch (e) {
        console.error("AI matching error:", e);
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">My Donations</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Track live pickup status, handover verification codes, and matched NGO logistics.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/impact"
            className="rounded-md border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
          >
            🌱 Impact & Certificate
          </Link>
          <Link
            to="/donor/new"
            className="rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark transition-colors shadow-xs"
          >
            + Post Food
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-md border-l-4 border-danger bg-red-50 p-3 text-xs sm:text-sm text-danger">
          {error}
        </div>
      )}

      {items === null && (
        <div className="rounded-lg border border-line bg-white p-12 text-center text-sm text-muted">
          Loading your listings…
        </div>
      )}

      {items && items.length === 0 && (
        <div className="rounded-lg border border-line bg-white p-12 text-center">
          <span className="text-4xl">📦</span>
          <h3 className="mt-2 font-serif text-lg font-semibold text-ink">No food listings posted yet</h3>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Got surplus food from an event or dinner service? List it in seconds to notify verified NGOs.
          </p>
          <Link
            to="/donor/new"
            className="mt-4 inline-block rounded-md bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-dark"
          >
            Post Food Now
          </Link>
        </div>
      )}

      {/* Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items?.map((l) => {
          const claim = activeClaimFor(l.id);
          const matches = aiMatches[l.id];
          const imgUrl = getFoodImage(l.food_type, l.image_url);

          return (
            <div
              key={l.id}
              className="flex flex-col rounded-lg border border-line bg-white shadow-xs hover:shadow-md transition-shadow overflow-hidden"
            >
              {/* Food Image with Badges */}
              <div className="relative h-44 w-full bg-paper overflow-hidden">
                <img
                  src={imgUrl}
                  alt={l.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

                <div className="absolute top-3 left-3">
                  <span className="rounded-full bg-black/60 backdrop-blur-sm px-2.5 py-0.8 text-[11px] font-semibold text-white">
                    {l.food_type}
                  </span>
                </div>

                <div className="absolute top-3 right-3">
                  <StatusChip status={l.status} />
                </div>

                <div className="absolute bottom-3 left-3 text-white text-xs font-mono">
                  {ACTIVE.includes(l.status) ? `⏳ ${timeLeft(l.safe_until)}` : shortDate(l.created_at)}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-serif text-base font-bold text-ink leading-snug">
                    {l.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-brand">
                    🍽️ {l.quantity_servings} Servings
                  </p>
                  <p className="mt-1 text-xs text-muted line-clamp-2">📍 {l.address}</p>

                  {/* Active Handover Panel with OTP and live GPS driver map */}
                  {claim && WITH_PANEL.includes(l.status) && (
                    <div className="mt-3">
                      <HandoverPanel
                        claim={claim}
                        status={l.status}
                        track={tracks[claim.id]}
                        pickup={{ latitude: l.latitude, longitude: l.longitude }}
                      />
                    </div>
                  )}

                  {/* AI Smart Matching Recommendations */}
                  {l.status === "available" && (
                    <div className="mt-3 border-t border-dashed border-line pt-2.5">
                      <button
                        type="button"
                        onClick={() => toggleAiMatches(l.id)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                      >
                        <span>🤖</span>
                        <span>
                          {openAiId === l.id ? "Hide Recommendations" : "AI Smart NGO Recommendations"}
                        </span>
                      </button>

                      {openAiId === l.id && (
                        <div className="mt-2 rounded-md border border-line bg-paper p-3 text-xs space-y-2">
                          <p className="font-semibold text-ink">
                            Top matched NGOs by distance & capacity:
                          </p>
                          {!matches ? (
                            <p className="text-muted">Analyzing nearby verified NGOs…</p>
                          ) : matches.length === 0 ? (
                            <p className="text-muted">No NGOs registered in this zone yet.</p>
                          ) : (
                            matches.slice(0, 3).map((m) => (
                              <div
                                key={m.ngo_id}
                                className="rounded bg-white p-2 border border-line flex items-center justify-between"
                              >
                                <div>
                                  <span className="font-semibold text-ink">{m.ngo_name}</span>
                                  <span className="ml-1 text-muted">({m.distance_km} km)</span>
                                  <div className="flex gap-1 mt-0.5">
                                    {m.badges.map((b) => (
                                      <span key={b} className="text-[9px] font-bold text-brand bg-paper px-1 py-0.2 rounded">
                                        {b}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <span className="font-mono text-xs font-bold text-brand">{m.match_score}%</span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer: Cancel button */}
                {["available", "claimed"].includes(l.status) && (
                  <div className="pt-2 border-t border-line flex justify-end">
                    <button
                      onClick={() => cancel(l.id)}
                      className="text-xs font-semibold text-danger hover:underline"
                    >
                      Cancel Listing
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
