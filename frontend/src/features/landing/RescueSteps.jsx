import { useState } from "react";
import { ClipboardList, HandHeart, KeyRound, Truck } from "lucide-react";
import Icon from "../../components/Icon";

const steps = [
  [ClipboardList, "List the food", "A kitchen posts the food type, servings, collection point and deadline. Verified NGOs can see the listing while the pickup window is open."],
  [Truck, "Arrange pickup", "An NGO checks the amount and time available, claims the donation and starts the trip. The team can share its location with the donor."],
  [KeyRound, "Verify handover", "When the volunteer arrives, the donor shares a one-time code. The platform checks the code before marking the food as collected."],
  [HandHeart, "Confirm delivery", "The NGO distributes the food and confirms delivery. The donated servings then count toward the platform's impact totals."],
];

export default function RescueSteps() {
  const [selected, select] = useState(0);
  return (
    <section className="wrap process" id="process">
      <p className="eyebrow">How it works</p>
      <div className="story">
        <h2>After service ends,<br />the clock is ticking.</h2>
        <p>When a buffet closes, a kitchen may have dozens of portions left and only a short window to share them. Finding a nearby team, arranging transport and confirming pickup all take time.</p>
      </div>
      <ol className="steps">
        {steps.map(([icon, title], i) => (
          <li key={title}>
            <button type="button" aria-pressed={selected === i} aria-controls="step-description" onClick={() => select(i)}>
              <Icon glyph={icon} size={24} /> <span>0{i + 1}</span> {title}
            </button>
          </li>
        ))}
      </ol>
      <p id="step-description" aria-live="polite"><span key={selected}>{steps[selected][2]}</span></p>
    </section>
  );
}
