import { useState } from "react";
import { CircleCheck, X } from "lucide-react";
import Icon from "./Icon";

export default function Notice({children}) {
  const [closed, dismiss] = useState(false);
  if (closed || !children) return null;
  return <div className="notice" role="status">
    <Icon glyph={CircleCheck}/>{children}
    <button type="button" aria-label="Dismiss notification" onClick={()=>dismiss(true)}><Icon glyph={X}/></button>
  </div>;
}
