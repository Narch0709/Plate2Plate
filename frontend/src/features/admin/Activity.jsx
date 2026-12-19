import { useState } from "react";
import useResource from "../../hooks/useResource";
import useLive from "../../hooks/useLive";

export default function Activity() {
  const [pages, set] = useState([]);
  const [exceptions, filter] = useState(false);
  const {data, error, reload} = useResource("/admin/activity" + (pages.length ? "?before="+pages.at(-1) : ""));
  useLive(msg=>{ if (!pages.length && msg.type!=="location") reload(); });
  if (error) return <button onClick={reload}>{error}. Retry</button>;
  if (!data) return <p role="status">Loading activity...</p>;
  const rows = data.filter(e=>!exceptions || ["expired","cancelled","REJECTED"].includes(e.status));
  return <section className="sheet space-y-4">
    <div className="tools">
      <label><input type="checkbox" checked={exceptions} onChange={e=>filter(e.target.checked)}/> Cancellations, expiries and rejections on this page</label>
      <button className="underline" onClick={reload}>Refresh</button>
    </div>
    {rows.map(event=><div key={event.id} className="grid gap-2 sm:grid-cols-4 border-t border-line py-3 text-sm">
      <time>{new Date(event.created_at).toLocaleString()}</time>
      <span className="capitalize">{event.entity_type} #{event.entity_id}</span>
      <strong>{event.status.replaceAll("_"," ")}</strong>{event.note && <p>{event.note}</p>}
      <span>{event.actor || (event.actor_id ? "User "+event.actor_id : "System")}</span>
    </div>)}
    {!rows.length && <p>No matching events on this page.</p>}
    <div className="tools">
      <button className="action-btn" disabled={!pages.length} onClick={()=>set(pages.slice(0,-1))}>Newer</button>
      <button className="action-btn" disabled={data.length<100} onClick={()=>set([...pages,data.at(-1).id])}>Older</button>
    </div>
  </section>;
}
