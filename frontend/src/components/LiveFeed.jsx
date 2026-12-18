import { useState } from "react";
import { Bell, Radio, WifiOff } from "lucide-react";
import useLive from "../hooks/useLive";
import Icon from "./Icon";

export default function LiveFeed() {
  const [connection, setConnection] = useState("Connecting");
  const [events, setEvents] = useState([]);
  useLive(msg => {
    if (msg.type === "connected") setConnection("Live");
    if (msg.type === "offline") setConnection("Reconnecting");
    if (!["listing_status", "transfer_status", "assignment"].includes(msg.type)) return;
    const text = msg.type === "assignment" ? "Volunteer assignment updated" :
      [msg.title || msg.item, msg.status?.replaceAll("_", " ")].join(" / ");
    const time = new Date().toLocaleTimeString();
    setEvents(prev => [{time, text}, ...prev].slice(0, 12));
  });
  return <details className="relative">
    <summary className="cursor-pointer list-none p-2 text-brand" aria-label={"Activity. " + connection}>
      <Icon glyph={Bell} /> <span className="hidden xl:inline text-xs">{connection}</span>
      {!!events.length && <sup>{events.length}</sup>}
    </summary>
    <div className="absolute right-[-5rem] sm:right-0 top-full bg-white border border-line shadow-lg w-64 p-4 text-sm max-h-80 overflow-auto">
      <p><Icon glyph={connection === "Live" ? Radio : WifiOff} /> {connection}</p>
      {!events.length && <p className="mt-3 text-muted">No updates this session.</p>}
      {events.map(({time,text}, i) => <p className="border-t border-line py-2" key={i}><small>{time}</small><br/>{text}</p>)}
    </div>
    <span className="sr-only" role="status">{events[0]?.text}</span>
  </details>;
}
