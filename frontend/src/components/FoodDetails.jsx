export default function FoodDetails({ item }) {
  const date = value => value && new Date(value).toLocaleString();
  return <details className="my-3 text-sm">
    <summary className="font-semibold text-brand">Food and pickup details</summary>
    <dl className="mt-3 space-y-2">
      {[["Quantity",item.quantity],["Prepared",date(item.prepared_at)],["Deadline",date(item.safe_until)],
        ["Storage",item.storage],["Allergens and handling",item.safety],["Packaging",item.description],
        ["Address",item.address]].map(([label,value]) => value && <div key={label}><dt className="text-muted">{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </details>;
}
