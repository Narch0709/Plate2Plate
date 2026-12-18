import { useState } from "react";
import { MapPin } from "lucide-react";
import Icon from "../../components/Icon";
import { distance } from "../../lib/food";
import useResource from "../../hooks/useResource";

export default function Partners({ partners, choose }) {
  const [query, search] = useState("");
  const { data } = useResource("/profile");
  const rows = partners.map(p=>({...p,km:distance(data,p)}))
    .filter(p=>[p.org_name,p.name,p.address].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>(a.km??Infinity)-(b.km??Infinity));
  return <details className="sheet">
    <summary className="text-xl"><Icon glyph={MapPin}/> Find partner NGOs ({partners.length})</summary>
    <input className="control" type="search" aria-label="Search partners" placeholder="Organisation or area" value={query} onChange={e=>search(e.target.value)} />
    {rows.map(p=><div className="tools py-4 border-b border-line" key={p.id}>
      <div className="grow"><strong>{p.org_name || p.name}</strong><p>{p.address} {p.km == null ? "Distance unavailable" : p.km.toFixed(1)+" km from base"}</p></div>
      <button className="action-btn" onClick={()=>choose(p.id,"offer")}>Offer food</button>
      <button className="action-btn" onClick={()=>choose(p.id,"request")}>Request food</button>
    </div>)}
    {!rows.length && <p>No matching verified partners.</p>}
  </details>;
}
