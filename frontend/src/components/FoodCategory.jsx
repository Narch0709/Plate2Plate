import { Apple, Croissant, CupSoda, Package, Soup, Utensils } from "lucide-react";
import Icon from "./Icon";

const categories = {
  "Cooked meals": Soup, "Bakery items": Croissant, "Bakery & Baked Goods": Croissant,
  "Fruits and vegetables": Apple, "Packaged food": Package, "Packaged Meals": Package,
  Beverages: CupSoda,
};

export default function FoodCategory({type}) {
  return <span><Icon glyph={categories[type] || Utensils} size={15}/> {type}</span>;
}
