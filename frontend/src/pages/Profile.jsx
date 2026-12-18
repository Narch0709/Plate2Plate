import { useState } from "react";
import { LocateFixed, Save } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth/session";
import Icon from "../components/Icon";
import useResource from "../hooks/useResource";
import { foodTypes } from "../lib/food";

export default function Profile() {
  const { data, error, reload } = useResource("/profile");
  if (error) return <button onClick={reload}>{error}. Retry</button>;
  return data ? <ProfileForm initial={data} /> : <p role="status">Loading settings...</p>;
}

function ProfileForm({ initial }) {
  const { user, setUser } = useAuth();
  const [form, set] = useState(initial);
  const [notice, notify] = useState("");
  const [busy, pending] = useState(false);
  const ngo = user.role === "ngo";
  function locate() {
    if (!navigator.geolocation) return notify("Location unavailable in this browser.");
    pending(true);
    navigator.geolocation.getCurrentPosition(({coords}) => {
      set(f => ({...f, latitude: coords.latitude, longitude: coords.longitude}));
      pending(false);
      notify("Location captured. Save to confirm.");
    }, () => { pending(false); notify("Location unavailable. Check browser permissions."); }, {timeout: 10000});
  }
  async function save(event) {
    event.preventDefault();
    pending(true);
    try {
      const data = await api("/profile", {method:"PUT", body:form});
      set(data);
      setUser({...user, name:data.name, org_name:data.org_name});
      notify("Settings saved.");
    } catch (e) { notify(e.message); } finally { pending(false); }
  }
  return <form className="profile-grid" onSubmit={save}>
    <header><h1>Organisation settings</h1><p>{user.email}</p></header>
    <fieldset disabled={busy} className="sheet grid sm:grid-cols-2 gap-4">
      {[[ "name","Your name",100 ],["org_name","Organisation",150],["phone","Phone",20],["address","Address",300]].map(([key,label,max]) =>
        <label key={key}>{label}<input className="control" required={key==="name"} readOnly={ngo && key==="org_name"} maxLength={max}
          value={form[key] ?? ""} onChange={e=>set({...form,[key]:e.target.value || null})}/></label>)}
      {ngo && <>
        <label>Servings per pickup<input className="control" type="number" min="1" max="1000000" value={form.capacity ?? ""}
          onChange={e=>set({...form,capacity:Number(e.target.value)||null})}/></label>
        <label>Preferred food<select className="control" value={form.food_preference || ""} onChange={e=>set({...form,food_preference:e.target.value || null})}>
          <option value="">All categories</option>{foodTypes.map(t=><option key={t}>{t}</option>)}
        </select></label>
        <div className="sm:col-span-2 space-y-3">
          <p>Save your collection base for matching. Other verified NGOs can see this location and address. Organisation names are locked after approval.</p>
          {form.latitude != null && <p>{form.latitude.toFixed(4)}, {form.longitude.toFixed(4)} <button type="button" className="underline" onClick={()=>set({...form, latitude:null, longitude:null})}>Clear location</button></p>}
          <button type="button" className="action-btn" onClick={locate}><Icon glyph={LocateFixed}/> Use current location</button>
        </div>
      </>}
    </fieldset>
    <div className="tools justify-end"><p role="status">{notice}</p>
    <button disabled={busy} className="action-btn"><Icon glyph={Save}/> Save changes</button></div>
  </form>;
}
