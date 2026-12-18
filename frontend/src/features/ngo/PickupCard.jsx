import Confirm from "../../components/Confirm";
import TravelEstimate from "../../components/TravelEstimate";
import Assignment from "./Assignment";
import FoodDetails from "../../components/FoodDetails";
import { Check, CircleX, MapPinOff, MapPin, MapPinned, Navigation, Radio, ShieldCheck, Utensils } from "lucide-react";
import Icon from "../../components/Icon";
import { useState } from "react";
import { api } from "../../api";
import TrackingMap from "../../components/TrackingMap";
import StatusChip from "../../components/StatusChip";
import Timeline from "../../components/Timeline";
import useShareLocation from "../../hooks/useShareLocation";
import FoodPhoto from "../../components/FoodPhoto";

const label = "block text-[11px] font-semibold uppercase tracking-wider text-muted";

export default function PickupCard({ claim, onChange }) {
  const l = claim.listing;
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sharing, share] = useState(false);
  const { position, track, error: locationError, lastShared } = useShareLocation({
    claimId: claim.id,
    enabled: sharing && l.status === "in_transit",
  });

  const hasPickup = l.latitude != null && l.longitude != null;

  async function act(path, body) {
    setBusy(true);
    setError("");
    try {
      await api(`/claims/${claim.id}/${path}`, { method: "POST", body });
      setOtp("");
      onChange(path);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const [confirm, ask] = useState(false);
  const primary =
    "rounded-md bg-brand px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-brand-dark transition-colors disabled:opacity-60 shadow-xs";

  return (
    <div className="pickup">
      {confirm && <Confirm title="Cancel this pickup?" description="The donation will be available to other NGOs if the pickup window is still open." close={()=>ask(false)} accept={()=>act("cancel")}/>}
      <div className="pickup-heading">
        <FoodPhoto item={l} className="thumbnail"/>
        <div><strong>{l.donor?.org_name || l.donor?.name}</strong><p>{l.food_type}</p></div>
        <StatusChip status={l.status}/>
      </div>
      <div className="pickup-content">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
            {l.title}
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-brand">
            <Icon glyph={Utensils} /> {l.quantity_servings} Servings
          </p>
          <p className="mt-1 text-xs text-muted flex items-start gap-1">
            <span><Icon glyph={MapPin} /></span>
            <span>{l.address}</span>
          </p>

          <FoodDetails item={l}/>
          {["claimed","in_transit"].includes(l.status) && <Assignment claim={claim} refresh={onChange}/>}
          <div className="mt-4 border-t border-line pt-4">
            <Timeline status={l.status} />
          </div>

          {error && (
            <p role="alert" className="mt-3 rounded border-l-4 border-danger bg-[#fff0f2] px-3 py-2 text-xs text-danger">
              {error}
            </p>
          )}

          {/* Action Stages */}
          <div className="pickup-actions space-y-4">
            {l.status === "claimed" && (
              <div className="space-y-2">
                <p className="text-xs text-muted">
                  You claimed this food. Ready to send a volunteer or vehicle?
                </p>
                <button onClick={() => act("start")} disabled={busy} className={primary}>
                  <Icon glyph={Navigation} /> Start pickup
                </button>
              </div>
            )}

            {l.status === "in_transit" && (
              <>
                <div className="rounded-md bg-paper p-3 border border-line text-xs space-y-1">
                  <button className="underline" aria-pressed={sharing} onClick={()=>share(!sharing)}>
                    {sharing ? "Stop sharing" : "Share this device location with donor"}
                  </button>
                  <p>Keep this page open during collection. Only the travelling volunteer should share.</p>
                  {sharing && <span role="status" className={locationError ? "text-danger" : "text-brand"}>
                    <Icon glyph={locationError ? MapPinOff : Radio} />{" "}
                    {locationError || (lastShared
                      ? "Location shared at " + new Date(lastShared).toLocaleTimeString()
                      : "Waiting for GPS and permission to share your location")}
                  </span>}
                  {sharing && <TravelEstimate track={track}/>}
                </div>

                {hasPickup && (
                  <div className="space-y-2">
                    <TrackingMap
                      pickup={{ latitude: l.latitude, longitude: l.longitude }}
                      driver={position}
                    />
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${l.latitude},${l.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand underline"
                    >
                      <span><Icon glyph={MapPinned} /> Open Driving Directions in Google Maps</span>
                    </a>
                  </div>
                )}

                {/* Handover OTP Verification */}
                <div className="otp-box space-y-2">
                  <label className={label}>Enter Handover Code from Donor</label>
                  <p className="text-[11px] text-muted">
                    Ask the donor for their 6-digit handover code upon arrival.
                  </p>
                  <div className="flex gap-2">
                    <input
                      aria-label="Donor handover code"
                      inputMode="numeric" autoComplete="one-time-code"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      className="min-w-0 w-full rounded-md border border-line bg-white px-3 py-2 font-mono text-lg font-bold tracking-[0.25em] outline-none focus:border-brand"
                    />
                    <button
                      onClick={() => act("verify-pickup", { otp })}
                      disabled={busy || otp.length !== 6}
                      className={primary}
                    >
                      <Icon glyph={ShieldCheck} /> Verify
                    </button>
                  </div>
                </div>
              </>
            )}

            {l.status === "picked_up" && (
              <div className="rounded-md bg-[#e5f5f2] border border-[#b7ded4] p-3.5 space-y-2">
                <span className="text-xs font-bold text-[#206857]">
                  <Icon glyph={Check} /> Food collected! In transit to shelter.
                </span>
                <p className="text-[11px] text-muted">
                  Confirm when the food is safely delivered and distributed.
                </p>
                <button onClick={() => act("deliver")} disabled={busy} className={primary}>
                  <Icon glyph={Check} /> Confirm distribution
                </button>
              </div>
            )}

            {["claimed", "in_transit"].includes(l.status) && (
              <div className="pt-2 flex justify-end">
                <button
                  onClick={()=>ask(true)}
                  disabled={busy}
                  className="text-xs font-semibold text-danger hover:underline"
                >
                  <Icon glyph={CircleX} /> Cancel pickup
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
