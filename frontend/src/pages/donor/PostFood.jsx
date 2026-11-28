import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import { useAuth } from "../../AuthContext";
import { PRESET_OPTIONS } from "../../lib/images";

const FOOD_TYPES = [
  "Cooked meals",
  "Bakery items",
  "Fruits and vegetables",
  "Packaged food",
  "Beverages",
  "Other",
];
const WINDOWS = [1, 2, 3, 4, 6, 8];

const field =
  "mt-1 w-full rounded-md border border-line bg-white px-3.5 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand";
const label = "block text-[11px] font-semibold uppercase tracking-wider text-muted";

export default function PostFood() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: "",
    food_type: FOOD_TYPES[0],
    quantity_servings: "",
    description: "",
    address: user?.address || "",
  });
  const [photo, setPhoto] = useState(PRESET_OPTIONS[0].url);
  const [hours, setHours] = useState(4);
  const [coords, setCoords] = useState(null);
  const [locMsg, setLocMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // AI Surplus Predictor State
  const [showAi, setShowAi] = useState(false);
  const [aiForm, setAiForm] = useState({
    event_type: "buffet",
    attendees: 120,
    meal_type: "dinner",
    day_of_week: new Date().getDay(),
    planned_servings: 140,
  });
  const [aiResult, setAiResult] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  function captureLocation() {
    if (!navigator.geolocation) {
      setLocMsg("This browser cannot share its location.");
      return;
    }
    setLocMsg("Getting location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocMsg("Location captured ✓");
      },
      () => setLocMsg("Could not get location. Address will be used instead."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  // Handle donor camera click / photo upload
  function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height *= maxDim / width;
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width *= maxDim / height;
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        // Compressed base64 JPEG
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.78);
        setPhoto(compressedDataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  async function runAiPredict() {
    setAiBusy(true);
    try {
      const data = await api("/ai/predict-surplus", {
        method: "POST",
        body: aiForm,
      });
      setAiResult(data);
    } catch (e) {
      alert("AI Prediction error: " + e.message);
    } finally {
      setAiBusy(false);
    }
  }

  function applyAiResult() {
    if (!aiResult) return;
    setForm((prev) => ({
      ...prev,
      quantity_servings: String(aiResult.predicted_surplus_servings),
      description: (prev.description ? prev.description + " · " : "") + aiResult.explanation,
    }));
    setHours(aiResult.suggested_safe_hours);
    setShowAi(false);
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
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
          safe_until: new Date(Date.now() + hours * 3600 * 1000).toISOString(),
          image_url: photo || null,
        },
      });
      navigate("/donor");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">Post Surplus Food</h1>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            List prepared meals, bakery batches, or catering surplus to notify verified NGOs nearby.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAi(!showAi)}
          className="self-start sm:self-auto flex items-center gap-1.5 rounded-md border border-brand bg-paper px-3.5 py-2 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-all shadow-xs"
        >
          <span>{showAi ? "✕ Close Estimator" : "✨ AI Surplus Estimator"}</span>
        </button>
      </div>

      {/* AI Surplus Estimator Banner */}
      {showAi && (
        <div className="rounded-lg border border-brand bg-paper p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-brand/20 pb-3">
            <div>
              <h3 className="font-serif text-base font-bold text-brand">
                Machine Learning Surplus Predictor (scikit-learn)
              </h3>
              <p className="text-xs text-muted">
                Estimates surplus servings and safe holding time from planned event attendance.
              </p>
            </div>
            <span className="self-start rounded bg-white px-2.5 py-1 text-[10px] font-mono font-bold text-brand border border-brand/30">
              Evaluated Model: MAE 16.3 · R² 0.937
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className={label}>Event Type</label>
              <select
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
              <label className={label}>Attendees</label>
              <input
                type="number"
                className={field}
                value={aiForm.attendees}
                onChange={(e) => setAiForm({ ...aiForm, attendees: Number(e.target.value) })}
              />
            </div>

            <div>
              <label className={label}>Meal Type</label>
              <select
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
              <label className={label}>Planned Servings</label>
              <input
                type="number"
                className={field}
                value={aiForm.planned_servings}
                onChange={(e) => setAiForm({ ...aiForm, planned_servings: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-brand/20 pt-3">
            <button
              type="button"
              onClick={runAiPredict}
              disabled={aiBusy}
              className="rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark transition-colors"
            >
              {aiBusy ? "Calculating with Random Forest…" : "⚡ Predict Expected Surplus"}
            </button>

            {aiResult && (
              <div className="flex items-center gap-3">
                <div>
                  <span className="font-mono text-base font-bold text-brand">
                    ~{aiResult.predicted_surplus_servings} servings
                  </span>
                  <span className="ml-2 text-xs text-muted">
                    (safe for {aiResult.suggested_safe_hours}h)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={applyAiResult}
                  className="rounded-md bg-accent px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 shadow-xs"
                >
                  ✓ Apply to Form
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Form: Two Columns on Laptop / Desktop */}
      <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (5 cols): Food Photography & Camera Capture */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-line bg-white p-4 shadow-xs">
            <label className={label}>Food Photograph</label>
            <p className="mt-0.5 text-xs text-muted">
              Click a picture of your prepared food or choose a web image.
            </p>

            {/* Photo Preview Box */}
            <div className="mt-3 relative h-56 w-full rounded-md border-2 border-dashed border-gray-300 bg-paper overflow-hidden flex items-center justify-center">
              {photo ? (
                <>
                  <img src={photo} alt="Food donation preview" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded bg-white/90 backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-ink hover:bg-white shadow-xs"
                    >
                      📷 Retake Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhoto("")}
                      className="rounded bg-red-600/90 backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 shadow-xs"
                    >
                      Remove
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-4">
                  <span className="text-4xl">📸</span>
                  <p className="mt-2 text-xs font-semibold text-ink">No picture added yet</p>
                  <p className="text-[11px] text-muted">Snap with camera or select a photo</p>
                </div>
              )}
            </div>

            {/* Camera / Upload Action Button */}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              ref={fileInputRef}
              onChange={handlePhotoSelect}
              className="hidden"
            />

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 rounded-md bg-paper border border-brand py-2 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <span>📷</span>
                <span>Click / Upload Picture</span>
              </button>
            </div>

            {/* Quick Web Presets */}
            <div className="mt-4 pt-3 border-t border-line">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Or select a high-res web photo:
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESET_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setPhoto(opt.url)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                      photo === opt.url
                        ? "border-brand bg-brand text-white font-semibold"
                        : "border-line bg-paper text-ink hover:border-gray-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): Donation Specs & Timing */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-lg border border-line bg-white p-5 shadow-xs space-y-4">
            <div>
              <label className={label}>What is being donated</label>
              <input
                className={field}
                placeholder="e.g. Wedding Feast Surplus - Paneer Butter Masala, Dal & Jeera Rice"
                value={form.title}
                onChange={set("title")}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>Food Type Category</label>
                <select className={field} value={form.food_type} onChange={set("food_type")}>
                  {FOOD_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={label}>Estimated Servings</label>
                <input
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
              <label className={label}>Preparation & Packaging Notes</label>
              <textarea
                className={field}
                rows={2}
                placeholder="e.g. Freshly prepared 1 hour ago. Hot-held in insulated culinary containers."
                value={form.description}
                onChange={set("description")}
              />
            </div>

            <div>
              <label className={label}>Pickup Location & Address</label>
              <input
                className={field}
                placeholder="e.g. Grand Hyatt Main Kitchen Entrance, Guindy, Chennai"
                value={form.address}
                onChange={set("address")}
                required
              />

              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={captureLocation}
                  className="rounded border border-brand bg-paper px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                >
                  📍 Use Current GPS Location
                </button>
                <span className="text-xs text-muted">{locMsg}</span>
              </div>
            </div>

            <div>
              <label className={label}>Safe to Eat For (Expiry Window)</label>
              <div className="mt-1.5 grid grid-cols-6 gap-2">
                {WINDOWS.map((h) => (
                  <button
                    type="button"
                    key={h}
                    onClick={() => setHours(h)}
                    className={`rounded-md border py-2 text-xs font-bold transition-all ${
                      hours === h
                        ? "border-brand bg-brand text-white shadow-xs"
                        : "border-line bg-paper text-ink hover:border-gray-400"
                    }`}
                  >
                    {h} hr
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                System will notify NGOs within direct driving distance and automatically expire when safe holding window concludes.
              </p>
            </div>

            {error && (
              <div className="rounded border-l-4 border-danger bg-red-50 p-3 text-xs text-danger">
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-md bg-brand py-3 text-sm font-bold text-white hover:bg-brand-dark transition-all disabled:opacity-50 shadow-md"
              >
                {busy ? "Broadcasting to Verified NGOs…" : "🚀 Post Food for Instant Pickup"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
