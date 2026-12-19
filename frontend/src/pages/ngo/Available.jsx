import FoodCategory from "../../components/FoodCategory";
import Empty from "../../components/Empty";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, SlidersHorizontal, Clock, MapPin, Search, Soup, Utensils } from "lucide-react";
import { api } from "../../api";
import useLive from "../../hooks/useLive";
import useResource from "../../hooks/useResource";
import useTick from "../../hooks/useTick";
import FoodPhoto from "../../components/FoodPhoto";
import { timeLeft } from "../../lib/format";
import { findDonations } from "../../lib/market";
import Icon from "../../components/Icon";
import FoodDetails from "../../components/FoodDetails";

const initial = { query:"", category:"", order:"fit", radius:"" };

export default function Available() {
  const navigate = useNavigate();
  const { data:items, error, reload } = useResource("/listings");
  const { data:profile, error:profileError } = useResource("/profile");
  const [expanded, toggle] = useState(false);
  const [filters, change] = useState(initial);
  const [busy, setBusy] = useState(null);
  const [notice, notify] = useState("");
  const now = useTick(1000);
  useLive(msg => { if (["connected","listing_status"].includes(msg.type)) reload(); });
  const capacity = filters.capacity ?? profile?.capacity ?? "";
  const results = findDonations(items || [], profile, {...filters,capacity}, now);
  // Only animate changes to membership or order, never the countdown ticks.
  const resultOrder = results.map(item=>item.id).join(",");
  const grid = useRef(null);
  useLayoutEffect(()=>{
    if (!grid.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const motion = grid.current.animate(
      [{opacity:0.78, translate:"0 4px"}, {opacity:1, translate:"0 0"}],
      {duration:180, easing:"ease-out"}
    );
    return ()=>motion.cancel();
  }, [resultOrder]);

  const field = key => ({value:filters[key], onChange:e=>change({...filters,[key]:e.target.value}), className:"control"});

  async function claim(id) {
    setBusy(id);
    notify("");
    try {
      await api("/claims/listing/" + id, {method:"POST"});
      navigate("/ngo/pickups", {state:{claimed:true}});
    } catch(e) {
      notify(e.message);
      setBusy(null);
      reload();
    }
  }

  return <div className="market space-y-6">
    <header><h1>Food marketplace</h1>
      <p>Choose a collection your team can complete before the deadline.</p>
    </header>
    <section className={"sheet space-y-4"+(expanded ? " expanded" : "")} aria-label="Find food">
      <div className={"tools market-tools"+(expanded ? " expanded" : "")}>
        <label><Icon glyph={Search} /> Search<input type="search" {...field("query")} placeholder="Dish, donor or area" /></label>
        <button className="filter-toggle secondary" aria-label="Toggle marketplace filters" aria-expanded={expanded} onClick={()=>toggle(!expanded)}><Icon glyph={SlidersHorizontal}/></button>
        <label>Food type<select {...field("category")}><option value="">All food</option>
          {[...new Set(items?.map(i=>i.food_type))].map(t=><option key={t}>{t}</option>)}</select></label>
        <label>Max servings<input {...field("capacity")} type="number" min="1" value={capacity} placeholder="Any" /></label>
        <label>Radius<select {...field("radius")} disabled={profile?.latitude==null}><option value="">Any distance</option>
          {[2,5,10,25,50].map(d=><option key={d} value={d}>{d} km</option>)}</select></label>
        <label>Sort by<select {...field("order")}><option value="fit">Recommended</option><option value="expiry">Expiring first</option>
          <option value="near" disabled={profile?.latitude==null}>Nearest</option><option value="new">Newest</option></select></label>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link className="underline" to="/settings">{profileError || (profile?.latitude==null ? "Set your collection base for distance sorting" : "Distances from your saved base, as the crow flies")}</Link>
        <button className="underline" onClick={()=>change({...initial,capacity:""})}>Clear filters</button>
      </div>
      <details className="text-sm text-muted"><summary>How recommendations work</summary>
        Preferred food types, pickups within 5 km and deadlines within an hour rank higher.
        Trips that may exceed the time left at 25 km/h rank lower. Check actual road conditions before claiming.
      </details>
    </section>
    {notice && <p role="alert" className="text-danger">{notice}</p>}
    {error && <button onClick={reload}>{error}. Retry</button>}
    {!items && !error && <div className="skeleton" role="status">Checking available donations...</div>}
    {items && <p role="status"><Icon glyph={Soup}/> {results.length} {results.length === 1 ? "donation" : "donations"} available</p>}
    {items && !results.length && <Empty title="No matching donations">Try a wider radius or clear your filters. New listings appear here automatically.</Empty>}
    <div ref={grid} className="market-list">
      {results.map(l=><article key={l.id} className="flex flex-col">
        <div className="relative">
          <FoodPhoto item={l} className="w-full h-44 object-cover" />
          <span className={l.urgent ? "expiry urgent" : "expiry"}>
            <Icon glyph={Clock}/> {timeLeft(l.safe_until)}
          </span>
        </div>
        <div className="flex flex-col grow p-5 gap-2">
          <p className="category"><FoodCategory type={l.food_type}/> / {l.donor?.org_name || l.donor?.name}</p>
          <h2 className="text-2xl leading-tight">{l.title}</h2>
          <p><Icon glyph={Utensils}/> {l.quantity_servings} servings {l.quantity && " / " + l.quantity}</p>
          <p className="text-sm"><Icon glyph={MapPin}/> {l.km == null ? "Distance unavailable" : l.km.toFixed(1)+" km"} / {l.address}</p>
          <p className="reasons">{l.reasons.map(reason=><span key={reason}>{reason}</span>)}</p>
          {l.late && <strong className="text-danger">Travel may exceed the pickup window.</strong>}
          <FoodDetails item={l}/>
          <button className="action-btn mt-auto" aria-busy={busy===l.id} disabled={busy!=null} onClick={()=>claim(l.id)}>
            {busy===l.id ? "Claiming..." : "Claim food"} <Icon glyph={ArrowRight}/>
          </button>
        </div>
      </article>)}
    </div>
  </div>;
}
