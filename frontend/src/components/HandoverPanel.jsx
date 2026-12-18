import CodeTimer from "./CodeTimer";
import TravelEstimate from "./TravelEstimate";
import { KeyRound } from "lucide-react";
import Icon from "./Icon";
import { useEffect, useState } from "react";
import { api } from "../api";
import TrackingMap from "./TrackingMap";
import Timeline from "./Timeline";

export default function HandoverPanel({ claim, status, track, pickup }) {
  const [code, setCode] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [initial, setInitial] = useState(null);

  const ngoName = claim.ngo.org_name || claim.ngo.name;
  const canGenerate = ["claimed", "in_transit"].includes(status);
  const hasPickup = pickup?.latitude != null && pickup?.longitude != null;

  useEffect(() => {
    if (status === "in_transit") {
      const refresh = () => api(`/claims/${claim.id}/track`)
        .then(data=>{ setInitial(data); setTrackingError(""); })
        .catch(() => setTrackingError("Tracking unavailable. Retrying shortly."));
      refresh();
      const timer = setInterval(refresh, 30000);
      return () => clearInterval(timer);
    }
  }, [claim.id, status]);

  const latest = !initial?.last_update || (track && Date.parse(track.last_update) >= Date.parse(initial.last_update)) ? track || initial : initial;
  const driver =
    latest?.ngo_latitude != null
      ? { latitude: latest.ngo_latitude, longitude: latest.ngo_longitude }
      : null;

  async function generate() {
    setBusy(true);
    setError("");
    try {
      setCode(await api(`/claims/${claim.id}/otp`, { method: "POST" }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="handover">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Collected by</p>
      <p className="mt-0.5 font-medium">{ngoName}</p>
      {claim.volunteer && <p>Volunteer / {claim.volunteer}</p>}

      <div className="mt-3">
        <Timeline status={status} />
      </div>

      {status === "in_transit" && hasPickup && (
        <div className="mt-3">
          <TrackingMap pickup={pickup} driver={driver} />
        </div>
      )}
      {status === "in_transit" && !hasPickup && (
        <p className="mt-3 text-xs text-muted">
          This listing has no map location. Use the location button when posting food to enable live tracking.
        </p>
      )}

      {status === "in_transit" && (
        trackingError ? <p role="alert">{trackingError}</p> : <TravelEstimate track={latest}/>
      )}

      {canGenerate && (
        <div className="otp-box">
          {code ? <CodeTimer code={code}/> : (
            <p className="text-sm text-muted"><Icon glyph={KeyRound} /> Generate a handover code when the volunteer arrives.</p>
          )}
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
          <button
            onClick={generate}
            disabled={busy}
            className="mt-3 rounded-[4px] border border-brand px-4 py-2 text-sm font-semibold text-brand disabled:opacity-60"
          >
            <Icon glyph={KeyRound} /> {code ? "Generate a new code" : "Generate handover code"}
          </button>
        </div>
      )}
    </div>
  );
}