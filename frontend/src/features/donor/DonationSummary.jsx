import Counter from "../../components/Counter";
import { ClipboardList, PackageCheck, Scale, Soup } from "lucide-react";
import Icon from "../../components/Icon";

import { groups } from "./groups";

export default function DonationSummary({ items, group, change }) {
  const complete = items.filter(l => l.status === "delivered");
  const meals = complete.reduce((sum,l) => sum + l.quantity_servings, 0);
  return <>
    <dl className="metrics">
      {[[ClipboardList,"Listings",items.length],[PackageCheck,"Delivered",complete.length],[Soup,"Meals rescued",meals],
        [Scale,"Est. kg rescued",(meals * .4).toFixed(1)]].map(([icon,title,value]) =>
        <div key={title}><dt><Icon glyph={icon}/> {title}</dt><dd><Counter value={Number(value)}/></dd></div>)}
    </dl>
    <p className="assumption">Weight assumes 0.4 kg per delivered serving.</p>
    <h2>My donations</h2>
    <div className="filters">{Object.keys(groups).map(key =>
      <button key={key} aria-pressed={group===key} onClick={()=>change(key)}>{key}</button>)}</div>
  </>;
}
