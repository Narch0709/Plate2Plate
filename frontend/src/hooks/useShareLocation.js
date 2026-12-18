import { useEffect, useState } from "react";
import { api } from "../api";

export default function useShareLocation({ claimId, enabled }) {
  const [update, setUpdate] = useState({});
  const gps = navigator.geolocation;

  useEffect(() => {
    if (!enabled || !gps) return;
    const watch = { active: true, lastSent: 0, sequence: 0 };

    const watchId = gps.watchPosition(
      async ({ coords: { latitude, longitude } }) => {
        const now = Date.now();
        if (!watch.active || now - watch.lastSent < 3500) return;
        watch.lastSent = now;
        const current = ++watch.sequence;
        const position = { latitude, longitude };
        try {
          const track = await api(`/claims/${claimId}/location`, { method: "POST", body: position });
          if (watch.active && current === watch.sequence) setUpdate({ claimId, position, track, lastShared: now });
        } catch {
          if (watch.active && current === watch.sequence) {
            setUpdate({ claimId, position, error: "Location update failed. Check your connection." });
          }
        }
      },
      ({ code }) => {
        watch.sequence++;
        const error = code === 1
          ? "Location blocked. Allow location access in browser settings."
          : "GPS unavailable. Check your device location settings.";
        if (watch.active) setUpdate({ claimId, error });
      },
      { enableHighAccuracy: true, timeout: 20000 }
    );
    return () => {
      watch.active = false;
      gps.clearWatch(watchId);
    };
  }, [claimId, enabled, gps]);

  if (!gps) return { error: "Location sharing is unavailable in this browser." };
  return enabled && update.claimId === claimId ? update : {};
}
