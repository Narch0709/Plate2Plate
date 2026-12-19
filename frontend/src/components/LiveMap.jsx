import { MapPin, Truck } from "lucide-react";
import { createPortal } from "react-dom";
import Icon from "./Icon";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function markerOptions(html, title, background) {
  return {
    title,
    icon: L.divIcon({
      html,
      className: `grid place-items-center rounded-full border-2 border-white text-white ${background}`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    }),
  };
}

export default function LiveMap({ pickup, driver, onPick, height = 220 }) {
  const [origin] = useState(() => document.createElement("span"));
  const [vehicle] = useState(() => document.createElement("span"));
  const el = useRef(null);
  const map = useRef(null);
  const driverMarker = useRef(null);
  const route = useRef(null);

  // Create the map once for this pickup point
  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false }).setView(
      [pickup.latitude, pickup.longitude],
      onPick ? 17 : 14
    );
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    L.marker([pickup.latitude, pickup.longitude], markerOptions(origin, "Food pickup", "bg-ink")).addTo(m);
    if (onPick) {
      m.on("click", ({ latlng }) => {
        const {lat, lng} = latlng.wrap();
        onPick({latitude:lat, longitude:lng});
      });
    }
    map.current = m;

    return () => {
      m.remove();
      map.current = null;
      driverMarker.current = null;
      route.current = null;
    };
  }, [pickup.latitude, pickup.longitude, origin, onPick]);

  // Move the volunteer's marker whenever a new position arrives
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (driver?.latitude == null || driver.longitude == null) {
      driverMarker.current?.remove();
      route.current?.remove();
      driverMarker.current = null;
      route.current = null;
      return;
    }

    const pos = [driver.latitude, driver.longitude];
    const dest = [pickup.latitude, pickup.longitude];

    if (!driverMarker.current) {
      driverMarker.current = L.marker(pos, markerOptions(vehicle, "Volunteer location", "bg-brand")).addTo(m);
      route.current = L.polyline([pos, dest], {
        color: "#527A60",
        weight: 2,
        dashArray: "4 6",
      }).addTo(m);
      m.fitBounds(L.latLngBounds([pos, dest]), { padding: [30, 30], maxZoom: 16 });
    } else {
      driverMarker.current.setLatLng(pos);
      route.current.setLatLngs([pos, dest]);
    }
  }, [driver, pickup.latitude, pickup.longitude, vehicle]);

  return (
    <>
      <div ref={el} style={{ height }} role="region" aria-label={onPick ? "Select pickup location" : "Pickup tracking map"} className="isolate border border-line" />
      {createPortal(<Icon glyph={MapPin} />, origin)}
      {createPortal(<Icon glyph={Truck} />, vehicle)}
    </>
  );
}