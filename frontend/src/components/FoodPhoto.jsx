import { useState } from "react";
import { getFoodImage, PRESET_OPTIONS } from "../lib/images";
import meal from "../assets/shared-meal.webp";

export default function FoodPhoto({ item, className }) {
  const [unavailable, mark] = useState(false);
  const src = getFoodImage(item.food_type,item.image_url);
  const representative = !item.image_url || PRESET_OPTIONS.some(p=>p.url===item.image_url);
  return <img src={unavailable ? meal : src} alt={representative || unavailable ? "Illustrative food photograph" : item.title}
    className={className} loading="lazy" referrerPolicy="no-referrer" onError={()=>mark(true)} />;
}
