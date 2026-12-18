import { CircleCheck, CircleX, Clock, HandHeart, PackageCheck, Soup, Truck } from "lucide-react";

export const statusIcons = {
  requested: Clock,
  accepted: HandHeart,
  completed: CircleCheck,
  rejected: CircleX,
  declined: CircleX,
  available: Soup,
  claimed: HandHeart,
  in_transit: Truck,
  picked_up: PackageCheck,
  delivered: CircleCheck,
  cancelled: CircleX,
  expired: Clock,
};
