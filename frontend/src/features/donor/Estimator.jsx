import { useState } from "react";
import { ChartSpline, Check } from "lucide-react";
import {api} from "../../api";
import Icon from "../../components/Icon";
import {field, label} from "./fields";

export default function Estimator({apply}) {
  const [error, setError] = useState("");
  const [aiForm, setAiForm] = useState(() => ({
    event_type: "buffet",
    attendees: 120,
    meal_type: "dinner",
    day_of_week: (new Date().getDay() + 6) % 7,
    planned_servings: 140,
  }));
  const [aiResult, setAiResult] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);

  async function runAiPredict() {
    setError('');
    setAiResult(null);
    setAiBusy(true);
    try {
      const data = await api("/ai/predict-surplus", {
        method: "POST",
        body: aiForm,
      });
      setAiResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setAiBusy(false);
    }
  }

  return (
        <div className="rounded-lg border border-brand bg-paper p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-brand/20 pb-3">
            <div>
              <h3 className="text-base font-bold text-brand">
                Machine Learning Surplus Predictor (scikit-learn)
              </h3>
              <p className="text-xs text-muted">
                Planning estimate from synthetic event data. Confirm portions with your kitchen.
              </p>
            </div>
            <span className="self-start rounded bg-white px-2.5 py-1 text-[10px] font-mono font-bold text-brand border border-brand/30">
              Experimental model
            </span>
          </div>

          {error && <p role="alert" className="text-danger">{error}</p>}
          <fieldset disabled={aiBusy} onChange={()=>setAiResult(null)} className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="event-type" className={label}>Event Type</label>
              <select id="event-type"
                className={field}
                value={aiForm.event_type}
                onChange={(e) => setAiForm({ ...aiForm, event_type: e.target.value })}
              >
                <option value="buffet">Hotel Buffet</option>
                <option value="wedding">Wedding Feast</option>
                <option value="corporate">Corporate Lunch</option>
                <option value="party">Party / Banquet</option>
                <option value="conference">Conference</option>
              </select>
            </div>

            <div>
              <label htmlFor="attendees" className={label}>Attendees</label>
              <input id="attendees"
                type="number"
                className={field}
                value={aiForm.attendees}
                onChange={(e) => setAiForm({ ...aiForm, attendees: Number(e.target.value) })}
              />
            </div>

            <div>
              <label htmlFor="meal-type" className={label}>Meal Type</label>
              <select id="meal-type"
                className={field}
                value={aiForm.meal_type}
                onChange={(e) => setAiForm({ ...aiForm, meal_type: e.target.value })}
              >
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="breakfast">Breakfast</option>
                <option value="snack">High Tea / Snack</option>
              </select>
            </div>

            <div>
              <label htmlFor="planned-servings" className={label}>Planned Servings</label>
              <input id="planned-servings"
                type="number"
                className={field}
                value={aiForm.planned_servings}
                onChange={(e) => setAiForm({ ...aiForm, planned_servings: Number(e.target.value) })}
              />
            </div>
          </fieldset>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-brand/20 pt-3">
            <button
              type="button"
              onClick={runAiPredict}
              disabled={aiBusy}
              className="rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark transition-colors"
            >
              {aiBusy ? "Calculating with Random Forest…" : <><Icon glyph={ChartSpline} /> Predict Expected Surplus</>}
            </button>

            {aiResult && (
              <div className="flex items-center gap-3">
                <div>
                  <span className="font-mono text-base font-bold text-brand">
                    ~{aiResult.predicted_surplus_servings} servings
                  </span>
                  <span className="ml-2 text-xs text-muted">
                    estimated
                  </span>
                </div>
                <button
                  type="button"
                  onClick={()=>apply(aiResult.predicted_surplus_servings)}
                  className="rounded-md bg-brand px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 shadow-xs"
                >
                  <Icon glyph={Check} /> Apply to Form
                </button>
              </div>
            )}
          </div>
        </div>
  );
}
