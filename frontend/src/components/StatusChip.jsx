import { Info } from "lucide-react";
import Icon from "./Icon";
import { statusIcons } from "../lib/statusIcons";
import { STATUS } from "../lib/format";

export default function StatusChip({status}) {
  return <span key={status} className="status-chip" data-stage={status}>
    <Icon glyph={statusIcons[status] || Info} size={15}/>
    {STATUS[status]?.label || status.replaceAll("_"," ")}
  </span>;
}
