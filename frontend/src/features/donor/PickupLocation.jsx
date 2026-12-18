import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import Icon from "../../components/Icon";
import TrackingMap from "../../components/TrackingMap";
import { locate } from "./locate";

export default function PickupLocation({ pin, update, locating, setLocating, address }) {
  const cancel = useRef(null);
  const [error, notify] = useState("");
  useEffect(() => () => cancel.current?.(), []);

  function clear() {
    cancel.current?.();
    setLocating(false);
    update(null);
    notify("");
  }

  function capture() {
    clear();
    if (!window.isSecureContext) return notify("Open the site over HTTPS or localhost to use location.");
    if (!navigator.geolocation) return notify("Location is unavailable in this browser. Enter coordinates below.");
    setLocating(true);
    cancel.current = locate(navigator.geolocation, point => {
      update(point);
      setLocating(false);
    }, code => {
      setLocating(false);
      notify(code === 1
        ? "Location blocked. Allow location in site permissions and device settings, then retry."
        : "Could not get a fresh reading. Check device location services or enter coordinates below.");
    });
  }

  function apply(event) {
    const inputs = event.currentTarget.closest("details").querySelectorAll("input");
    const [latitude, longitude] = Array.from(inputs, input => input.valueAsNumber);
    if (![latitude,longitude].every(Number.isFinite) || Math.abs(latitude)>90 || Math.abs(longitude)>180) {
      notify("Enter a latitude from -90 to 90 and a longitude from -180 to 180.");
      return;
    }
    clear();
    update({latitude, longitude});
  }

  return <div className="mt-3 space-y-3 text-sm">
    <div className="flex flex-wrap gap-3 items-center">
      <button type="button" className="action-btn" disabled={locating} onClick={capture}>
        <Icon glyph={MapPin}/> {locating ? "Finding location..." : "Use current GPS location"}
      </button>
      {(pin || locating) && <button type="button" className="underline" onClick={clear}>{locating ? "Cancel" : "Clear pin"}</button>}
    </div>
    <p role="status">{locating ? "Checking accuracy for up to 15 seconds." : error || "Enter the pickup address above, including the entrance. GPS sets the map pin only."}</p>
    <details>
      <summary>Enter coordinates manually</summary>
      <div className="grid grid-cols-2 gap-2 my-2">
        <label>Latitude<input type="number" step="any" className="control"/></label>
        <label>Longitude<input type="number" step="any" className="control"/></label>
      </div>
      <button type="button" onClick={apply} className="underline">Set pickup pin</button>
    </details>
    {pin && <>
      <p className="font-mono">{pin.latitude.toFixed(6)}, {pin.longitude.toFixed(6)}</p>
      {pin.accuracy != null && <p className={pin.accuracy > 50 ? "font-semibold text-danger" : ""}>
        Reported accuracy radius {Math.ceil(pin.accuracy)} m. {pin.accuracy > 50 && "This reading is approximate."}
      </p>}
      <p>Tap the correct pickup entrance on the map to move the pin.</p>
      <TrackingMap pickup={pin} onPick={update} height={280}/>
      <label className="flex items-start gap-2">
        <input type="checkbox" className="mt-1" required key={[address,pin.latitude,pin.longitude].join("/")} />
        I confirm this pin matches the pickup address.
      </label>
    </>}
  </div>;
}
