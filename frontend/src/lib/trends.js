export function trends(data, from, through, interval) {
  const periods = new Map();
  const selected = [];
  for (const row of data) {
    const day = new Date(row.delivered_at).toISOString().slice(0,10);
    if ((from && day < from) || (through && day > through)) continue;
    const key = day.slice(0, interval==="month" ? 7 : 4);
    const bucket = periods.get(key) || {key, meals:0, count:0};
    bucket.meals += row.quantity_servings;
    bucket.count++;
    periods.set(key,bucket);
    selected.push(row);
  }
  return {
    periods:[...periods.values()].sort((a,b)=>a.key.localeCompare(b.key)),
    meals:selected.reduce((sum,row)=>sum+row.quantity_servings,0),
    count:selected.length,
    donors:new Set(selected.map(row=>row.donor_id)).size,
    ngos:new Set(selected.map(row=>row.ngo_id)).size,
  };
}
