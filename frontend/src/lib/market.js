import { distance } from "./food.js";

export function findDonations(items, profile, filters, now) {
  const {query, category, order, capacity, radius} = filters;
  const results = [];
  for (const item of items) {
    const minutes = (Date.parse(item.safe_until) - now) / 60000;
    if (!(minutes > 0) || (category && item.food_type !== category)) continue;
    const text = [item.title, item.food_type, item.address, item.description, item.donor?.org_name, item.donor?.name].join(" ");
    if (!text.toLowerCase().includes(query.trim().toLowerCase())) continue;
    if (capacity && item.quantity_servings > Number(capacity)) continue;
    const km = distance(profile, item);
    if (radius && (km == null || km > Number(radius))) continue;
    const preferred = item.food_type === profile?.food_preference;
    const near = km != null && km <= 5;
    const urgent = minutes <= 60;
    const late = km != null && km * 60 / 25 >= minutes;
    const reasons = [near && "Within 5 km", preferred && "Preferred category", urgent && "Under an hour", capacity && "Fits capacity"].filter(Boolean);
    const score = (preferred ? 3 : 0) + (urgent ? 2 : 0) + (near ? 2 : 0) - (late ? 10 : 0);
    results.push({...item, km, minutes, reasons, urgent, late, score});
  }
  return results.sort((a,b) => {
    if (order === "new") return Date.parse(b.created_at) - Date.parse(a.created_at);
    if (order === "near") return (a.km ?? Infinity) - (b.km ?? Infinity) || a.minutes - b.minutes;
    if (order === "expiry") return a.minutes - b.minutes;
    return b.score - a.score || a.minutes - b.minutes;
  });
}
