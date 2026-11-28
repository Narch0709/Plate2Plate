import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import Brand from "../components/Brand";

export default function Impact() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [cert, setCert] = useState(null);
  const [showCert, setShowCert] = useState(false);

  useEffect(() => {
    api("/impact/stats").then(setStats).catch(() => {});
  }, []);

  async function loadCertificate() {
    try {
      const data = await api("/impact/certificate");
      setCert(data);
      setShowCert(true);
    } catch (e) {
      alert("Could not load certificate: " + e.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Impact Dashboard</h1>
          <p className="mt-0.5 text-sm text-muted">
            Tangible social and environmental impact of food rescued via Plate2Plate.
          </p>
        </div>
        {user?.role === "donor" && (
          <button
            onClick={loadCertificate}
            className="rounded-[4px] border border-brand bg-paper px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white"
          >
            📜 View Certificate
          </button>
        )}
      </div>

      {/* Metrics Cards */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-[4px] border border-line bg-white p-4">
            <span className="text-2xl">🍲</span>
            <span className="mt-2 block font-mono text-3xl font-bold text-brand">{stats.meals_saved}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Meals Rescued</span>
            <p className="mt-1 text-[11px] text-muted">Directly distributed to shelters & soup kitchens.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <span className="text-2xl">⚖️</span>
            <span className="mt-2 block font-mono text-3xl font-bold text-ink">{stats.kg_diverted} kg</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Food Diverted</span>
            <p className="mt-1 text-[11px] text-muted">Prevented from rotting in landfills.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <span className="text-2xl">🌱</span>
            <span className="mt-2 block font-mono text-3xl font-bold text-accent">{stats.co2_prevented_kg} kg</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">CO₂e Prevented</span>
            <p className="mt-1 text-[11px] text-muted">Avoided methane & greenhouse emissions.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <span className="text-2xl">💧</span>
            <span className="mt-2 block font-mono text-2xl font-bold text-brand">
              {(stats.water_saved_litres / 1000).toFixed(1)}k L
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Water Conserved</span>
            <p className="mt-1 text-[11px] text-muted">Agricultural water embedded in rescued food.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <span className="text-2xl">🌳</span>
            <span className="mt-2 block font-mono text-2xl font-bold text-ink">{stats.trees_equivalent}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Trees Equivalent</span>
            <p className="mt-1 text-[11px] text-muted">Annual carbon absorption equivalence.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <span className="text-2xl">🚚</span>
            <span className="mt-2 block font-mono text-2xl font-bold text-accent">{stats.completed_deliveries}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Completed Trips</span>
            <p className="mt-1 text-[11px] text-muted">Safe handovers with OTP verification.</p>
          </div>
        </div>
      )}

      {/* Sustainable Goals alignment */}
      <div className="rounded-[4px] border border-line bg-paper p-4">
        <h3 className="font-serif text-base font-semibold">UN Sustainable Development Goals (SDGs)</h3>
        <p className="mt-1 text-xs text-muted">Plate2Plate directly advances:</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded border border-line bg-white p-2.5 text-xs">
            <strong className="text-brand">SDG 2: Zero Hunger</strong>
            <p className="text-muted mt-0.5">Ending hunger through localized real-time redistribution.</p>
          </div>
          <div className="rounded border border-line bg-white p-2.5 text-xs">
            <strong className="text-accent">SDG 12: Responsible Consumption</strong>
            <p className="text-muted mt-0.5">Halving food waste at hospitality and retail levels.</p>
          </div>
          <div className="rounded border border-line bg-white p-2.5 text-xs">
            <strong className="text-ink">SDG 13: Climate Action</strong>
            <p className="text-muted mt-0.5">Slashing methane from landfill organic decomposition.</p>
          </div>
        </div>
      </div>

      {/* Certificate Modal */}
      {showCert && cert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-[6px] border-4 border-brand bg-white p-6 shadow-2xl">
            <div className="flex justify-end">
              <button onClick={() => setShowCert(false)} className="text-muted hover:text-ink text-sm">✕</button>
            </div>

            <div className="text-center mt-2 border-b-2 border-brand pb-4">
              <Brand className="text-3xl" />
              <p className="mt-1 text-xs uppercase tracking-widest text-muted">Certificate of Social & Climate Impact</p>
            </div>

            <div className="my-6 text-center space-y-3">
              <p className="text-xs text-muted">This certifies that</p>
              <h2 className="font-serif text-2xl font-bold text-ink">{cert.donor_name}</h2>
              <p className="text-xs text-muted">{cert.donor_address}</p>

              <div className="my-4 rounded border border-line bg-paper p-4 grid grid-cols-3 gap-2">
                <div>
                  <span className="block font-mono text-xl font-bold text-brand">{cert.meals_contributed}</span>
                  <span className="text-[10px] uppercase text-muted">Meals Donated</span>
                </div>
                <div>
                  <span className="block font-mono text-xl font-bold text-ink">{cert.kg_diverted} kg</span>
                  <span className="text-[10px] uppercase text-muted">Food Rescued</span>
                </div>
                <div>
                  <span className="block font-mono text-xl font-bold text-accent">{cert.co2_saved_kg} kg</span>
                  <span className="text-[10px] uppercase text-muted">CO₂ Prevented</span>
                </div>
              </div>

              <p className="text-xs italic text-muted">
                In recognition of exceptional dedication to community nourishment and sustainable zero-waste operations.
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-3 text-[11px] text-muted">
              <div>
                <span>ID: </span>
                <span className="font-mono font-bold text-ink">{cert.certificate_id}</span>
                <p>Issued: {cert.issued_at}</p>
              </div>
              <div className="text-right">
                <span className="font-serif font-bold text-brand">Plate2Plate Network</span>
                <p>Verified Emission Offset</p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => window.print()}
                className="rounded-[4px] bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
              >
                🖨 Print / Save Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
