import { PackageOpen } from "lucide-react";
import Icon from "./Icon";

export default function Empty({title, children}) {
  return <div className="empty">
    <div className="parcel" aria-hidden="true">
      <svg viewBox="0 0 110 68" fill="none">
        <ellipse cx="55" cy="59" rx="42" ry="6" fill="#DCEBDD"/>
        <circle cx="54" cy="32" r="28" fill="#EFF5ED"/>
        <path d="M5 37Q17 9 37 19M75 46Q94 53 103 22" stroke="#527A60" strokeDasharray="3 4" strokeWidth="2"/>
        <circle cx="103" cy="22" r="4" fill="#4D9369"/>
      </svg>
      <Icon glyph={PackageOpen} size={36}/>
    </div>
    <h3>{title}</h3>{children}
  </div>;
}
