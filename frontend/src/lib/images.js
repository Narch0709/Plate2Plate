import { Apple, CookingPot, Croissant, Package, Salad } from "lucide-react";
// Curated real food photography for Plate2Plate
export const CATEGORY_IMAGES = {
  "Cooked meals": "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
  "Bakery items": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
  "Bakery & Baked Goods": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
  "Fruits and vegetables": "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80",
  "Packaged food": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
  "Packaged Meals": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
  "Beverages": "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=800&q=80",
  "Buffet": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
  "Other": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
};

export const PRESET_OPTIONS = [
  {
    icon: CookingPot,
    label: "Indian Feast / Curry",
    url: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
  },
  {
    icon: Croissant,
    label: "Artisan Breads & Pastries",
    url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
  },
  {
    icon: Package,
    label: "Boxed Meals / Wraps",
    url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
  },
  {
    icon: Salad,
    label: "Buffet Spread / Catering",
    url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
  },
  {
    icon: Apple,
    label: "Fresh Fruit & Produce",
    url: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80",
  },
];

export function getFoodImage(foodType, customUrl) {
  if (customUrl && customUrl.trim()) return customUrl;
  return CATEGORY_IMAGES[foodType] || CATEGORY_IMAGES["Cooked meals"];
}
