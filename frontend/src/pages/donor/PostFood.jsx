import PickupLocation from "../../features/donor/PickupLocation";
import PhotoPicker from "../../features/donor/PhotoPicker";
import Estimator from "../../features/donor/Estimator";
import { ChartSpline, Send, X } from "lucide-react";
import Icon from "../../components/Icon";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";

import { foodTypes as FOOD_TYPES } from "../../lib/food";
import FoodSafety from "../../features/donor/FoodSafety";
import useResource from "../../hooks/useResource";

import {field, label} from "../../features/donor/fields";

export default function PostFood() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    food_type: FOOD_TYPES[0],
    quantity_servings: "",
    description: "",
    address: "",
  });
  const [photo, setPhoto] = useState("");
  const { data: profile } = useResource("/profile");
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // AI Surplus Predictor State
  const [showAi, setShowAi] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (locating || busy) return;
    setError("");
    setBusy(true);
    try {
      const fields = new FormData(e.currentTarget);
      const prepared = new Date(fields.get("prepared"));
      const deadline = new Date(fields.get("deadline"));
      const details = Object.fromEntries(["quantity","storage","safety"].map(key => [key, fields.get(key).trim()]));
      if (!Object.values(details).every(Boolean) || !form.address.trim() || form.title.trim().length < 2)
        throw new Error("Complete the food name, address and handling details.");
      if (prepared > new Date() || deadline <= new Date() || deadline <= prepared)
        throw new Error("Check preparation time and choose a future pickup deadline.");
      await api("/listings", {
        method: "POST",
        body: {
          title: form.title,
          food_type: form.food_type,
          description: form.description || null,
          quantity_servings: Number(form.quantity_servings),
          address: form.address,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
          ...details, prepared_at: prepared.toISOString(), safe_until: deadline.toISOString(),
          image_url: photo || null,
        },
      });
      navigate("/donor", { replace:true, state:{ posted:true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="editor space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Post a donation</h1>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Describe the food and set a pickup window for verified NGOs.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={showAi} onClick={() => setShowAi(!showAi)}
          className="self-start sm:self-auto flex items-center gap-1.5 rounded-md border border-brand bg-paper px-3.5 py-2 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-all shadow-xs"
        >
          <span>{showAi ? <><Icon glyph={X} /> Close Estimator</> : <><Icon glyph={ChartSpline} /> AI Surplus Estimator</>}</span>
        </button>
      </div>

      {showAi && <Estimator apply={amount=>{
        setForm(prev=>({...prev,quantity_servings:String(amount)}));
        setShowAi(false);
      }}/>}

      {/* Main Form: Two Columns on Laptop / Desktop */}
      <form onSubmit={submit} className="posting">
        <PhotoPicker photo={photo} setPhoto={setPhoto}/>

        {/* Right Column (7 cols): Donation Specs & Timing */}
        <div className="specs">
          <div className="rounded-lg border border-line bg-white p-5 shadow-xs space-y-4">
            <div>
              <h2 className="mb-4">Food details</h2><label htmlFor="what-is-being-donated" className={label}>Food name</label>
              <input id="what-is-being-donated" minLength={2} maxLength={150}
                className={field}
                placeholder="e.g. Wedding Feast Surplus - Paneer Butter Masala, Dal & Jeera Rice"
                value={form.title}
                onChange={set("title")}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="food-type-category" className={label}>Category</label>
                <select id="food-type-category" className={field} value={form.food_type} onChange={set("food_type")}>
                  {FOOD_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="estimated-servings" className={label}>Estimated servings</label>
                <input id="estimated-servings"
                  type="number"
                  min="1"
                  className={field}
                  placeholder="e.g. 85"
                  value={form.quantity_servings}
                  onChange={set("quantity_servings")}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="preparation-packaging-notes" className={label}>Preparation and packaging notes</label>
              <textarea id="preparation-packaging-notes"
                className={field}
                rows={2}
                placeholder="e.g. Freshly prepared 1 hour ago. Hot-held in insulated culinary containers."
                value={form.description}
                onChange={set("description")}
              />
            </div>

            <div>
              <label htmlFor="pickup-location-address" className={label}>Pickup address</label>
              <input id="pickup-location-address" maxLength={300}
                className={field}
                placeholder="e.g. Grand Hyatt Main Kitchen Entrance, Guindy, Chennai"
                value={form.address}
                onChange={set("address")}
                required
              />

              {profile?.address && <button type="button" className="underline my-2" onClick={() => setForm({...form,address:profile.address})}>Use saved address</button>}
              <PickupLocation pin={coords} update={setCoords} locating={locating} setLocating={setLocating} address={form.address}/>
            </div>

            <FoodSafety />
            {error && (
              <div role="alert" className="rounded border-l-4 border-danger bg-blush p-3 text-xs text-danger">
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                aria-busy={busy || locating} disabled={busy || locating}
                className="w-full rounded-md bg-brand py-3 text-sm font-bold text-white hover:bg-brand-dark transition-all disabled:opacity-50 shadow-md"
              >
                {busy ? "Publishing…" : <><Icon glyph={Send} /> Publish donation</>}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
