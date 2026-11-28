import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import useLive from "../../hooks/useLive";
import useTick from "../../hooks/useTick";
import { timeLeft } from "../../lib/format";
import { getFoodImage } from "../../lib/images";

export default function Available() {
  const navigate = useNavigate();
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  useTick();

  const load = useCallback(() => {
    api("/listings")
      .then((data) => {
        setItems(data);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLive((msg) => {
    if (msg.type === "listing_status") load();
  });

  async function claim(id) {
    setBusyId(id);
    try {
      await api(`/claims/listing/${id}`, { method: "POST" });
      navigate("/ngo/pickups");
    } catch (e) {
      setError(e.message);
      setBusyId(null);
      load();
    }
  }

  const filtered = items?.filter((l) => {
    if (filter === "all") return true;
    return l.food_type?.toLowerCase().includes(filter.toLowerCase());
  }) ?? [];

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Available Surplus Food
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Live feed of donations from hotels, banquets & caterers. Claim instantly to route to your shelter.
          </p>
        </div>

        {/* Quick Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Items" },
            { id: "cooked", label: "Cooked Feasts" },
            { id: "bakery", label: "Bakery" },
            { id: "packaged", label: "Packaged" },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === cat.id
                  ? "bg-brand text-white shadow-xs"
                  : "bg-white border border-line text-muted hover:text-ink hover:border-gray-300"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-md border-l-4 border-accent bg-amber-50 p-3 text-xs sm:text-sm text-amber-900">
          {error}
        </div>
      )}

      {items === null && !error && (
        <div className="rounded-lg border border-line bg-white p-12 text-center text-muted text-sm">
          Loading live available food feeds…
        </div>
      )}

      {items && filtered.length === 0 && (
        <div className="rounded-lg border border-line bg-white p-12 text-center">
          <span className="text-4xl">🍲</span>
          <h3 className="mt-2 font-serif text-lg font-semibold text-ink">No food listings match this filter</h3>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            New listings appear dynamically without requiring manual page refresh.
          </p>
        </div>
      )}

      {/* Responsive Grid: 1 col on mobile, 2 on tablet, 3 on desktop/laptop */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {filtered.map((l) => {
          const imgUrl = getFoodImage(l.food_type, l.image_url);

          return (
            <div
              key={l.id}
              className="flex flex-col rounded-lg border border-line bg-white shadow-xs hover:shadow-md transition-shadow duration-200 overflow-hidden"
            >
              {/* Food Image with Overlays */}
              <div className="relative h-48 w-full bg-paper overflow-hidden">
                <img
                  src={imgUrl}
                  alt={l.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

                {/* Badges on top of image */}
                <div className="absolute top-3 left-3">
                  <span className="rounded-full bg-black/60 backdrop-blur-sm px-2.5 py-0.8 text-[11px] font-semibold text-white tracking-wide">
                    {l.food_type}
                  </span>
                </div>

                <div className="absolute top-3 right-3">
                  <span className="rounded-full bg-accent/90 backdrop-blur-sm px-2.5 py-0.8 text-[11px] font-mono font-bold text-white shadow-xs">
                    ⏳ {timeLeft(l.safe_until)}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-300">
                    {l.donor?.org_name || l.donor?.name}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-col flex-1 p-4 justify-between gap-3">
                <div>
                  <h3 className="font-serif text-base font-bold text-ink leading-snug line-clamp-2">
                    {l.title}
                  </h3>
                  {l.description && (
                    <p className="mt-1 text-xs text-muted line-clamp-2 italic">
                      "{l.description}"
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-3 text-xs text-ink">
                    <div className="flex items-center gap-1 font-semibold text-brand bg-paper px-2 py-0.8 rounded">
                      <span>🍽️</span>
                      <span>{l.quantity_servings} Servings</span>
                    </div>
                  </div>

                  <p className="mt-2.5 flex items-start gap-1.5 text-xs text-muted">
                    <span className="text-sm shrink-0">📍</span>
                    <span className="line-clamp-2">{l.address}</span>
                  </p>
                </div>

                {/* Claim Button */}
                <div className="pt-3 border-t border-line flex items-center justify-between">
                  <span className="text-[11px] text-muted">Ready for pickup</span>
                  <button
                    onClick={() => claim(l.id)}
                    disabled={busyId === l.id}
                    className="rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark transition-colors disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
                  >
                    {busyId === l.id ? "Claiming…" : "Claim Food →"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
