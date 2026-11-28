import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Destination marker: a square, like drop-off points in ride apps
const pickupIcon = L.divIcon({
  className: "",
  html: '<div style="width:16px;height:16px;background:#c2410c;border:3px solid #fff;box-shadow:0 0 0 1px #c2410c"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export default function LiveMap({ pickup, driver, height = 220 }) {
  const el = useRef(null);
  const map = useRef(null);
  const driverMarker = useRef(null);
  const route = useRef(null);

  // Create the map once for this pickup point
  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false }).setView(
      [pickup.latitude, pickup.longitude],
      14
    );
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      subdomains: "abcd",
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(m);
    L.marker([pickup.latitude, pickup.longitude], { icon: pickupIcon }).addTo(m);
    map.current = m;

    return () => {
      m.remove();
      map.current = null;
      driverMarker.current = null;
      route.current = null;
    };
  }, [pickup.latitude, pickup.longitude]);

  // Move the volunteer's dot whenever a new position arrives
  useEffect(() => {
    const m = map.current;
    if (!m || !driver || driver.latitude == null || driver.longitude == null) return;

    const pos = [driver.latitude, driver.longitude];
    const dest = [pickup.latitude, pickup.longitude];

    if (!driverMarker.current) {
      driverMarker.current = L.circleMarker(pos, {
        radius: 8,
        color: "#ffffff",
        weight: 3,
        fillColor: "#0e5a46",
        fillOpacity: 1,
      }).addTo(m);
      route.current = L.polyline([pos, dest], {
        color: "#0e5a46",
        weight: 2,
        dashArray: "4 6",
      }).addTo(m);
      m.fitBounds(L.latLngBounds([pos, dest]), { padding: [30, 30], maxZoom: 16 });
    } else {
      driverMarker.current.setLatLng(pos);
      route.current.setLatLngs([pos, dest]);
    }
  }, [driver, pickup.latitude, pickup.longitude]);

  return <div ref={el} style={{ height }} className="isolate border border-line" />;
}