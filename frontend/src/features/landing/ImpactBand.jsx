import Counter from "../../components/Counter";
import { useEffect, useState } from "react";
import { Leaf, PackageCheck, RefreshCw, Scale, Soup } from "lucide-react";
import Icon from "../../components/Icon";
import { api } from "../../api";

const metrics = [
  ["meals_saved", Soup, "Servings shared"],
  ["completed_deliveries", PackageCheck, "Completed deliveries"],
  ["kg_diverted", Scale, "Est. kg of food diverted"],
  ["co2_prevented_kg", Leaf, "Est. kg of CO2e avoided"],
];

export default function ImpactBand() {
  const [snapshot, setSnapshot] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const timer = {};
    const controller = new AbortController();
    const refresh = async () => {
      if (!document.hidden) {
        try {
          const stats = await api("/impact/stats", {
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
          });
          if (!metrics.every(([key]) => Number.isFinite(stats[key]) && stats[key] >= 0)) {
            throw new Error("Invalid impact response");
          }
          if (controller.signal.aborted) return;
          setSnapshot({ stats, time: new Date().toLocaleTimeString() });
          setFailed(false);
        } catch {
          if (!controller.signal.aborted) setFailed(true);
        }
      }
      if (!controller.signal.aborted) timer.id = setTimeout(refresh, 60000);
    };
    refresh();
    return () => { controller.abort(); clearTimeout(timer.id); };
  }, [attempt]);

  return (
    <section id="impact" className="band" aria-label="Platform impact">
      <div className="wrap">
        <div className="band-head">
          <h2 className="eyebrow">Our collective impact</h2>
          <div role="status">
            {snapshot && <span>Updated {snapshot.time} </span>}
            {failed && <button onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>
              <Icon glyph={RefreshCw} size={14} /> {snapshot ? "Refresh failed" : "Totals unavailable"}. Retry
            </button>}
            {!snapshot && !failed && "Loading totals..."}
          </div>
        </div>
        {(snapshot || !failed) && <dl>
          {metrics.map(([key, icon, title]) => (
            <div key={key}>
              <dt><Icon glyph={icon} /> {title}</dt>
              <dd>{snapshot ? <Counter value={snapshot.stats[key]}/> : <span className="loading-bar" />}</dd>
            </div>
          ))}
        </dl>}
        <details>
          <summary>How we count</summary>
          <p>Servings include delivered donations and completed NGO transfers, so food transferred again may count twice. Deliveries count completed pickup claims. The platform estimates 0.4 kg per serving and 1.9 kg of avoided CO2e per kg of food.</p>
        </details>
      </div>
    </section>
  );
}
