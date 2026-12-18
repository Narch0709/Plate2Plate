import DeliveryTrends from "../features/impact/DeliveryTrends";
import useLive from "../hooks/useLive";
import useResource from "../hooks/useResource";
import Modal from "../components/Modal";
import { Award, Droplet, Leaf, Printer, Scale, Soup, TreeDeciduous, Truck, X } from "lucide-react";
import Icon from "../components/Icon";
import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth/session";
import Brand from "../components/Brand";

export default function Impact() {
  const { user } = useAuth();
  const {data:stats, error, reload} = useResource("/impact/stats");
  useLive(msg=>{if (["delivered","completed"].includes(msg.status)) reload();});
  const [issue, setIssue] = useState("");
  const [cert, setCert] = useState(null);
  const [showCert, setShowCert] = useState(false);



  async function loadCertificate() {
    setIssue("");
    try {
      const data = await api("/impact/certificate");
      setCert(data);
      setShowCert(true);
    } catch (e) {
      setIssue(e.message);
    }
  }

  return (
    <div className="impact-page space-y-6">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Impact report</h1>
          <p className="mt-0.5 text-sm text-muted">
            Explore deliveries and estimated food waste avoided.
          </p>
        </div>
        {user?.role === "donor" && (
          <button
            onClick={loadCertificate}
            className="rounded-[4px] border border-brand bg-paper px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white"
          >
            <Icon glyph={Award} /> View Certificate
          </button>
        )}
      </div>

      {issue && <p role="alert">{issue}</p>}
      <DeliveryTrends role={user.role}/>
      <h2 className="text-2xl">Network totals</h2>
      <p className="text-sm text-muted">Includes completed NGO transfers, which can count the same food again. Environmental estimates use 0.4 kg and 400 litres per serving, 1.9 kg CO2e per kg of food and 21 kg CO2e per tree per year.</p>
      {error && <button onClick={reload}>{error}. Retry</button>}
      {stats && (
        <div className="network-grid">
          <div className="rounded-[4px] border border-line bg-white p-4">
            <Icon glyph={Soup} size={24} />
            <span className="mt-2 block font-mono text-3xl font-bold text-brand">{stats.meals_saved}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Meals Rescued</span>
            <p className="mt-1 text-[11px] text-muted">Servings across deliveries and transfers.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <Icon glyph={Scale} size={24} />
            <span className="mt-2 block font-mono text-3xl font-bold text-ink">{stats.kg_diverted} kg</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Food Diverted</span>
            <p className="mt-1 text-[11px] text-muted">Prevented from rotting in landfills.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <Icon glyph={Leaf} size={24} />
            <span className="mt-2 block font-mono text-3xl font-bold text-brand">{stats.co2_prevented_kg} kg</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">CO₂e Prevented</span>
            <p className="mt-1 text-[11px] text-muted">Avoided methane & greenhouse emissions.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <Icon glyph={Droplet} size={24} />
            <span className="mt-2 block font-mono text-2xl font-bold text-brand">
              {(stats.water_saved_litres / 1000).toFixed(1)}k L
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Water Conserved</span>
            <p className="mt-1 text-[11px] text-muted">Agricultural water embedded in rescued food.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <Icon glyph={TreeDeciduous} size={24} />
            <span className="mt-2 block font-mono text-2xl font-bold text-ink">{stats.trees_equivalent}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Trees Equivalent</span>
            <p className="mt-1 text-[11px] text-muted">Annual carbon absorption equivalence.</p>
          </div>

          <div className="rounded-[4px] border border-line bg-white p-4">
            <Icon glyph={Truck} size={24} />
            <span className="mt-2 block font-mono text-2xl font-bold text-brand">{stats.completed_deliveries}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Completed Trips</span>
            <p className="mt-1 text-[11px] text-muted">Safe handovers with OTP verification.</p>
          </div>
        </div>
      )}

      {/* Sustainable Goals alignment */}
      <div className="rounded-[4px] border border-line bg-paper p-4">
        <h3 className="text-base font-semibold">UN Sustainable Development Goals (SDGs)</h3>
        <p className="mt-1 text-xs text-muted">Plate2Plate directly advances:</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded border border-line bg-white p-2.5 text-xs">
            <strong className="text-brand">SDG 2: Zero Hunger</strong>
            <p className="text-muted mt-0.5">Ending hunger through localized real-time redistribution.</p>
          </div>
          <div className="rounded border border-line bg-white p-2.5 text-xs">
            <strong className="text-brand">SDG 12: Responsible Consumption</strong>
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
        <Modal title="Donor certificate" close={()=>setShowCert(false)}>
          <div className="w-full max-w-lg rounded-[6px] border-4 border-brand bg-white p-6 shadow-2xl">
            <div className="flex justify-end">
              <button onClick={() => setShowCert(false)} className="text-muted hover:text-ink text-sm size-10" aria-label="Close certificate"><Icon glyph={X} /></button>
            </div>

            <div className="text-center mt-2 border-b-2 border-brand pb-4">
              <Brand className="text-3xl" />
              <p className="mt-1 text-xs uppercase tracking-widest text-muted">Certificate of Social & Climate Impact</p>
            </div>

            <div className="my-6 text-center space-y-3">
              <p className="text-xs text-muted">This certifies that</p>
              <h2 className="text-2xl font-bold text-ink">{cert.donor_name}</h2>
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
                  <span className="block font-mono text-xl font-bold text-brand">{cert.co2_saved_kg} kg</span>
                  <span className="text-[10px] uppercase text-muted">CO₂ Prevented</span>
                </div>
              </div>

              <p className="text-xs italic text-muted">
                Estimates use 0.4 kg per serving and 1.9 kg CO2e per kg diverted.
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-3 text-[11px] text-muted">
              <div>
                <span>ID: </span>
                <span className="font-mono font-bold text-ink">{cert.certificate_id}</span>
                <p>Issued: {cert.issued_at}</p>
              </div>
              <div className="text-right">
                <span className="font-bold text-brand">Plate2Plate Network</span>
                <p>Estimated climate impact</p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => window.print()}
                className="rounded-[4px] bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
              >
                <Icon glyph={Printer} /> Print / Save Certificate
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
