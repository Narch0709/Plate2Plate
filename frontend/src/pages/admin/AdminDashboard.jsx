import Empty from "../../components/Empty";
import Confirm from "../../components/Confirm";
import Notice from "../../components/Notice";
import { useState } from "react";
import { Activity as Pulse, ClipboardList, Handshake, Leaf, ShieldCheck, Soup, Timer, Users, X } from "lucide-react";
import { api } from "../../api";
import Icon from "../../components/Icon";
import StatusChip from "../../components/StatusChip";
import FoodDetails from "../../components/FoodDetails";
import useLive from "../../hooks/useLive";
import useResource from "../../hooks/useResource";
import Directory from "../../features/admin/Directory";
import Activity from "../../features/admin/Activity";

const tabs = {Approvals:ShieldCheck, Donations:ClipboardList, Transfers:Handshake, Accounts:Users, Activity:Pulse};

function Records({tab, people}) {
  const listings = tab==="Donations";
  const {data,error,reload} = useResource(listings ? "/admin/listings" : "/admin/transfers");
  const [query, search] = useState("");
  const [status, change] = useState("");
  useLive(msg=>{ if (["connected","listing_status","transfer_status"].includes(msg.type)) reload(); });
  if (error) return <button onClick={reload}>{error}. Retry</button>;
  if (!data) return <p role="status">Loading records...</p>;
  const names = new Map(people.map(p=>[p.id,p.org_name || p.name]));
  const party = id=>names.get(id) || "Account "+id;
  const owner = r=>listings ? party(r.donor_id) : party(r.from_ngo_id)+" to "+party(r.to_ngo_id);
  const rows = data.filter(r=>(!status || status===r.status) &&
    [r.title,r.item_description,r.address,owner(r)].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="sheet">
    <div className="tools">
      <label>Search {tab.toLowerCase()}<input className="control" type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      <label>Status<select className="control" value={status} onChange={e=>change(e.target.value)}>
        <option value="">All stages</option>{[...new Set(data.map(r=>r.status))].map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}
      </select></label>
    </div>
    <div className="record-grid record-head"><span>Food</span><span>Organisation</span><span>Quantity</span><span>Status</span></div>
    {rows.map(r=><div key={r.id} className="record-grid">
      <div><strong>#{r.id} {r.title || r.item_description}</strong>
        {listings ? <FoodDetails item={r}/> : <p>{r.note}</p>}
      </div>
      <div>{owner(r)}<p className="text-muted text-sm">{new Date(r.created_at).toLocaleString()}</p></div>
      <p>{r.quantity_servings} servings</p><StatusChip status={r.status}/>
    </div>)}
    {!rows.length && <p className="py-4">No matching records.</p>}
  </section>;
}

export default function AdminDashboard() {
  const [reject, setReject] = useState(null);
  const [tab, select] = useState("Approvals");
  const [notice, notify] = useState("");
  const [busy, pending] = useState(false);
  const stats = useResource("/admin/stats");
  const users = useResource("/admin/users");
  const contacts = useResource("/admin/contacts");
  const requests = useResource("/admin/ngos/pending");
  const sources = [stats, users, contacts, requests];
  const reload = () => sources.forEach(s=>s.reload());
  useLive(msg=>{ if (["connected","listing_status","transfer_status"].includes(msg.type)) stats.reload(); });

  async function action(path) {
    pending(true);
    try {
      const result = await api("/admin/"+path, {method:"POST"});
      notify(path==="expire-check" ? result.expired_count+" listings expired." : "Application reviewed.");
      reload();
    } catch(e) {notify(e.message);} finally {pending(false);}
  }

  const error = sources.find(s=>s.error)?.error;
  if (error) return <button onClick={reload}>{error}. Retry</button>;
  if (sources.some(s=>!s.data)) return <p className="skeleton" role="status">Loading operations...</p>;
  const byId = new Map(contacts.data.map(c=>[c.id,c]));
  const people = users.data.map(u=>({...u,...byId.get(u.id)}));
  const totals = stats.data;
  return <div className="operations space-y-6">
    <header className="tools">
      <div className="grow"><h1>Rescue operations</h1><p>{totals.donors_count} donors / {totals.verified_ngos_count} verified NGOs / {totals.in_progress_listings} pickups underway</p></div>
      <button onClick={reload} className="underline">Refresh</button>
      <button className="action-btn" disabled={busy} onClick={()=>action("expire-check")}><Icon glyph={Timer}/> Check expiry</button>
    </header>
    <dl className="metrics">{[[Soup,"Servings shared",totals.meals_saved],[Leaf,"Est. kg CO2e avoided",totals.co2_prevented_kg],[ClipboardList,"Available listings",totals.available_listings],[ShieldCheck,"Pending reviews",requests.data.length]].map(([icon,label,value])=>
      <div key={label}><dt><Icon glyph={icon}/> {label}</dt><dd>{value}</dd></div>)}</dl>
    <p className="assumption">Includes completed transfers. Estimates use 0.4 kg per serving and 1.9 kg CO2e per kg diverted.</p>
    <Notice key={notice}>{notice}</Notice>
    {reject && <Confirm title="Reject application?" description={"This permanently removes the pending application for "+(reject.org_name || reject.name)+"."} close={()=>setReject(null)} accept={()=>action("ngos/"+reject.id+"/reject")}/>}
    <div className="filters">{Object.entries(tabs).map(([name,icon])=>
      <button key={name} aria-pressed={tab===name} onClick={()=>select(name)}><Icon glyph={icon}/> {name}</button>)}</div>
    {tab==="Accounts" && <Directory people={people} reload={reload}/>}
    {tab==="Activity" && <Activity/>}
    {["Donations","Transfers"].includes(tab) && <Records key={tab} tab={tab} people={people}/>}
    {tab==="Approvals" && <section className="sheet">
      {!requests.data.length && <Empty title="All caught up">No NGO applications are waiting for review.</Empty>}
      {requests.data.map(u=><div key={u.id} className="tools border-b border-line py-4">
        <div className="grow"><strong>{u.org_name || u.name}</strong><p>{u.name} / {u.email}</p><p>{byId.get(u.id)?.address} {byId.get(u.id)?.phone}</p></div>
        <button disabled={busy} className="action-btn" onClick={()=>action("ngos/"+u.id+"/approve")}><Icon glyph={ShieldCheck}/> Approve</button>
        <button disabled={busy} className="text-danger p-2" onClick={()=>setReject(u)}><Icon glyph={X}/> Reject</button>
      </div>)}
    </section>}
  </div>;
}
