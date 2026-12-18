import Empty from "../../components/Empty";
import Notice from "../../components/Notice";
import PickupCard from "../../features/ngo/PickupCard";
import { useLocation } from "react-router-dom";
import Modal from "../../components/Modal";
import { Send, Star } from "lucide-react";
import Icon from "../../components/Icon";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import StatusChip from "../../components/StatusChip";
import useLive from "../../hooks/useLive";
import { shortDate } from "../../lib/format";
import FoodPhoto from "../../components/FoodPhoto";

const label = "block text-[11px] font-semibold uppercase tracking-wider text-muted";

export default function Pickups() {
  const { state } = useLocation();
  const [notice, notify] = useState(state?.claimed ? "Donation claimed. Arrange your collection below." : "");
  const [claims, setClaims] = useState(null);
  const [error, setError] = useState("");
  const [ratingClaim, setRatingClaim] = useState(null);
  const [stars, setStars] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingError, setRatingError] = useState("");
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
    if (["connected","assignment","listing_status"].includes(msg.type)) load();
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
      setRatingError(err.message);
    } finally {
      setRatingBusy(false);
    }
  }

  const active = claims?.filter((c) => c.status === "active") ?? [];
  const past = claims?.filter((c) => c.status !== "active") ?? [];

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Collections</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          {active.length} active / {past.length} past
        </p>
      </div>

      {error && <p className="rounded border-l-4 border-danger bg-[#fff0f2] p-3 text-xs text-danger">{error}</p>}
      <Notice key={notice}>{notice}</Notice>
      {claims === null && !error && <p className="skeleton" role="status">Loading your pickups…</p>}

      {claims && active.length === 0 && (
        <Empty title="No active pickups">Claim a donation in the marketplace to arrange a pickup.</Empty>
      )}

      {/* Active Pickups Responsive Grid */}
      <div className="pickup-list">
        {active.map((c) => (
          <PickupCard key={c.id} claim={c} onChange={action=>{notify(({start:"Journey started.","verify-pickup":"Pickup verified.",deliver:"Delivery confirmed.",cancel:"Pickup cancelled."})[action] || "");load();}} />
        ))}
      </div>

      {/* Pickup history */}
      {past.length > 0 && (
        <div className="pt-6 border-t border-line space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Pickup history</h2>
          {ratingMsg && (
            <p className="rounded bg-[#e5f5f2] border border-[#b7ded4] p-2.5 text-xs font-semibold text-[#206857]">
              {ratingMsg}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {past.map((c) => {

              return (
                <div key={c.id} className="flex gap-3 rounded-lg border border-line bg-white p-3 shadow-xs">
                  <FoodPhoto item={c.listing} className="h-16 w-16 rounded object-cover shrink-0 bg-paper" />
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
                            setRatingError(""); setRatingClaim(c);
                            setStars(5);
                            setFeedback("");
                          }}
                          className="text-[11px] font-semibold text-brand hover:underline"
                        >
                          <Icon glyph={Star} /> Rate Donor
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
        <Modal title="Rate donor" close={()=>setRatingClaim(null)}>
          <div className="w-full max-w-sm rounded-lg border border-line bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-ink">Rate Donor Handover</h3>
            <p className="mt-1 text-xs text-muted">
              Rate {ratingClaim.listing.donor?.org_name || ratingClaim.listing.donor?.name} for "{ratingClaim.listing.title}".
            </p>

            {ratingError && <p role="alert">{ratingError}</p>}
            <form onSubmit={submitRating} className="mt-4 space-y-3.5">
              <div>
                <label className={label}>Rating</label>
                <div className="mt-1 flex gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      type="button"
                      key={s}
                      aria-label={s === 1 ? "1 star" : s + " stars"}
                      aria-pressed={stars === s}
                      onClick={() => setStars(s)}
                      className={`size-9 transition-transform hover:scale-110 ${
                        s <= stars ? "text-brand" : "text-muted"
                      }`}
                    >
                      <Icon glyph={Star} size={24} fill={s <= stars ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={label}>Feedback (optional)</label>
                <textarea aria-label="Feedback" maxLength={300}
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
                  <Icon glyph={Send} /> {ratingBusy ? "Submitting…" : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
