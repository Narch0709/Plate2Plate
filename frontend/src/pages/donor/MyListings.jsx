import FoodCategory from "../../components/FoodCategory";
import { useAuth } from "../../auth/session";
import Confirm from "../../components/Confirm";
import Empty from "../../components/Empty";
import Notice from "../../components/Notice";
import { groups } from "../../features/donor/groups";
import DonationSummary from "../../features/donor/DonationSummary";
import FoodDetails from "../../components/FoodDetails";
import { useLocation } from "react-router-dom";
import { CircleX, Hourglass, Leaf, MapPin, Plus, ScanSearch, Utensils } from "lucide-react";
import Icon from "../../components/Icon";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import HandoverPanel from "../../components/HandoverPanel";
import StatusChip from "../../components/StatusChip";
import useLive from "../../hooks/useLive";
import useTick from "../../hooks/useTick";
import { shortDate, timeLeft } from "../../lib/format";
import FoodPhoto from "../../components/FoodPhoto";

const ACTIVE = ["available", "claimed", "in_transit"];
const WITH_PANEL = ["claimed", "in_transit", "picked_up"];

export default function MyListings() {
  const {user} = useAuth();
  const [removing, setRemoving] = useState(null);
  const [items, setItems] = useState(null);
  const [claims, setClaims] = useState([]);
  const [tracks, setTracks] = useState({});
  const [error, setError] = useState("");
  const [aiMatches, setAiMatches] = useState({});
  const [openAiId, setOpenAiId] = useState(null);
  const [group, change] = useState("History");
  const { state } = useLocation();
  const visible = items?.filter(item => !groups[group] || groups[group].includes(item.status));
  useTick(10000);

  const load = useCallback(() => {
    api("/listings/mine")
      .then(setItems)
      .catch((e) => setError(e.message));
    api("/claims/incoming")
      .then(setClaims)
      .catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLive((msg) => {
    if (["listing_status","connected","assignment"].includes(msg.type)) load();
    if (msg.type === "location") setTracks((t) => ({ ...t, [msg.claim_id]: msg }));
  });

  const activeClaimFor = (listingId) =>
    claims.find((c) => c.listing_id === listingId && c.status === "active");

  async function cancel(id) {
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
    try {
      const matches = await api(`/ai/match/${listingId}`);
      setAiMatches((prev) => ({ ...prev, [listingId]: matches }));
    } catch (e) {
      setError(e.message);
      setOpenAiId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="page-head">
        <div><h1>Welcome, {user.name.split(" ")[0]}</h1>
          <p>{items ? items.filter(item=>WITH_PANEL.includes(item.status)).length+" active pickups" : "Loading your donations..."}</p>
        </div>
        <div className="tools">
          <Link to="/impact" className="secondary"><Icon glyph={Leaf}/> Impact report</Link>
          <Link to="/donor/new" className="action-btn"><Icon glyph={Plus}/> Post food</Link>
        </div>
      </header>
      {removing && <Confirm title="Cancel donation?" description={removing.title+" will be withdrawn from pickup."} close={()=>setRemoving(null)} accept={()=>cancel(removing.id)}/>}
      {error && (
        <div role="alert" className="rounded-md border-l-4 border-danger bg-[#fff0f2] p-3 text-xs sm:text-sm text-danger">
          {error}
        </div>
      )}

      {state?.posted && <Notice>Donation published.</Notice>}
      {items && <DonationSummary items={items} group={group} change={change} />}
      {items && !visible.length && <Empty title={items.length ? "No donations in this view" : "Your first donation starts here"}>
        {items.length ? "Choose another stage to see your donations." : "Post surplus food to make it available to verified NGOs."}
      </Empty>}
      {!items && !error && <div className="skeleton" role="status">Loading donations...</div>}
      <div className="ledger">
        {visible?.map((l) => {
          const claim = activeClaimFor(l.id);
          const matches = aiMatches[l.id];

          return (
            <div key={l.id} className="donation">
              <div className="donation-line">
                <FoodPhoto item={l} className="thumbnail" />
                <div><h3>{l.title}</h3><small><FoodCategory type={l.food_type}/></small></div>
                <p><Icon glyph={Utensils} size={16}/> {l.quantity_servings} servings</p>
                <p>{ACTIVE.includes(l.status) ? <><Icon glyph={Hourglass} size={15}/> {timeLeft(l.safe_until)}</> : shortDate(l.created_at)}</p>
                <StatusChip status={l.status}/>
              </div>
              <div className="donation-body">
                <div>
                  <p className="text-sm text-muted"><Icon glyph={MapPin} size={15}/> {l.address}</p>
                  <FoodDetails item={l} />
                  {/* Active Handover Panel with OTP and live GPS driver map */}
                  {claim && WITH_PANEL.includes(l.status) && (
                    <div className="mt-3">
                      <HandoverPanel
                        key={claim.id}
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
                        <span><Icon glyph={ScanSearch} /></span>
                        <span>
                          {openAiId === l.id ? "Hide Recommendations" : "Find matching NGOs"}
                        </span>
                      </button>

                      {openAiId === l.id && (
                        <div className="mt-2 rounded-md border border-line bg-paper p-3 text-xs space-y-2">
                          <p className="font-semibold text-ink">
                            Fit score out of 100. Travel estimates use straight-line distance at 25 km/h. Unknown factors earn no points.
                          </p>
                          {!matches ? (
                            <p className="text-muted">Analyzing nearby verified NGOs…</p>
                          ) : matches.length === 0 ? (
                            <p className="text-muted">No eligible organisations for this pickup window.</p>
                          ) : (
                            matches.slice(0, 3).map((m) => (
                              <div
                                key={m.ngo_id}
                                className="rounded bg-white p-2 border border-line flex items-center justify-between"
                              >
                                <div>
                                  <span className="font-semibold text-ink">{m.ngo_name}</span>
                                  <span className="ml-1 text-muted">{m.distance_km == null ? "Location unknown" : m.distance_km + " km"}</span>
                                  <div className="flex flex-wrap gap-1 mt-0.5">
                                    {m.badges.map((b) => (
                                      <span key={b} className="text-[9px] font-bold text-brand bg-paper px-1 py-0.2 rounded">
                                        {b}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <span className="font-mono text-xs font-bold text-brand">{m.match_score}/100</span>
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
                  <div className="cancel-listing">
                    <button
                      onClick={() => setRemoving(l)}
                      className="text-xs font-semibold text-danger hover:underline"
                    >
                      <Icon glyph={CircleX} /> Cancel listing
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
