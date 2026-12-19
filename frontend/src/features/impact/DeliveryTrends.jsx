import { useState } from "react";
import { Leaf, PackageCheck, Scale, Soup } from "lucide-react";
import { trends } from "../../lib/trends";
import useResource from "../../hooks/useResource";
import useLive from "../../hooks/useLive";
import Icon from "../../components/Icon";
import Counter from "../../components/Counter";

export default function DeliveryTrends({role}) {
  const { data, error, reload } = useResource("/impact/deliveries");
  const [from, start] = useState("");
  const [through, end] = useState("");
  const [interval, group] = useState("month");
  const [selected, pick] = useState("");
  const [metric, display] = useState("meals");
  useLive(msg=>{if (msg.status==="delivered" || msg.type==="connected") reload();});
  if (error) return <button onClick={reload}>{error}. Retry delivery history</button>;
  if (!data) return <p className="sheet motion-safe:animate-pulse" role="status">Loading delivery history...</p>;
  const {periods, meals, count, donors, ngos} = trends(data,from,through,interval);
  const max = Math.max(1,...periods.map(p=>p[metric]));
  const current = periods.find(p=>p.key===selected) || periods.at(-1);
  const kg = meals * .4;
  const invalid = from && through && from>through;
  return <section className="trends space-y-5">
    <h2 className="text-2xl">{role==="admin" ? "Network deliveries" : "Your completed deliveries"}</h2>
    <div className="tools">
      <label>From (UTC)<input className="control" type="date" value={from} max={through} onChange={e=>start(e.target.value)}/></label>
      <label>Through (UTC)<input className="control" type="date" value={through} min={from} onChange={e=>end(e.target.value)}/></label>
      <label>Group by<select className="control" value={interval} onChange={e=>group(e.target.value)}><option value="month">Month</option><option value="year">Year</option></select></label>
      <label>Chart<select className="control" value={metric} onChange={e=>display(e.target.value)}><option value="meals">Servings</option><option value="count">Deliveries</option></select></label>
      <button className="action-btn" onClick={()=>{start("");end("");pick("");}}>All dates</button>
    </div>
    {invalid ? <p role="alert">Choose an end date on or after the start date.</p> : <>
      <dl className="metrics">
        {[[Soup,"Servings delivered",meals],[PackageCheck,"Deliveries",count],[Scale,"Est. kg diverted",kg],[Leaf,"Est. kg CO2e avoided",kg*1.9]].map(([icon,label,value])=>
          <div key={label}><dt><Icon glyph={icon}/> {label}</dt><dd><Counter value={value}/></dd></div>)}
      </dl>
      <div className="sheet">
        <h3 className="text-xl">Delivery activity</h3>
        <p>{donors} contributing {donors===1 ? "donor" : "donors"} / {ngos} collecting {ngos===1 ? "NGO" : "NGOs"}</p>
        {!current ? <p className="py-6">No dated deliveries in this range.</p> : <>
          <div className="my-4 flex items-end gap-2 border-b border-line overflow-x-auto" aria-label="Periods with completed deliveries">
            {periods.map(p=><button key={p.key} aria-pressed={p===current} onClick={()=>pick(p.key)} onFocus={()=>pick(p.key)}
              className="group flex flex-col justify-end items-center min-w-20 grow h-56 text-sm">
              <span>{p[metric]}</span>
              <span className="trend-bar block w-2/3 max-w-16 rounded-t-md bg-sage group-aria-pressed:bg-brand motion-safe:transition-all" style={{height:Math.max(2,158*p[metric]/max)}}/>
              <span className="py-2">{p.key}</span>
            </button>)}
          </div>
          <p role="status">{current.key} / {current.count} {current.count===1 ? "delivery" : "deliveries"} / {current.meals} servings / {(current.meals*.4).toFixed(1)} estimated kg</p>
        </>}
        <p className="mt-3 text-sm text-muted">Only dated, completed pickup claims count here. NGO transfers are excluded to avoid counting food twice. Weight assumes 0.4 kg per serving and emissions assume 1.9 kg CO2e per kg of food.</p>
      </div>
    </>}
  </section>;
}
