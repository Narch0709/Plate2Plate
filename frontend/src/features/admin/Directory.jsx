import { useState } from "react";
import { api } from "../../api";
import Icon from "../../components/Icon";
import { Save } from "lucide-react";

function Contact({person,reload}) {
  const [feedback, notify] = useState("");
  async function save(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    notify("Saving...");
    try {
      await api("/admin/contacts/"+person.id,{method:"PUT",body:{
        phone:fields.get("phone").trim() || null, address:fields.get("address").trim() || null,
      }});
      notify("Contact saved.");
      reload();
    } catch (err) { notify(err.message); }
  }
  return <details className="py-4 border-b border-line">
    <summary><strong>{person.org_name || person.name}</strong> / {person.role} / {person.email}</summary>
    <form className="tools pt-3" onSubmit={save}>
      <label>Phone<input className="control" name="phone" maxLength={20} defaultValue={person.phone} /></label>
      <label>Address<input className="control" name="address" maxLength={300} defaultValue={person.address} /></label>
      <button className="action-btn"><Icon glyph={Save}/> Save contact</button>
      <p role="status">{feedback}</p>
    </form>
  </details>;
}

export default function Directory({people, reload}) {
  const [role, filter] = useState("");
  const [query, search] = useState("");
  const rows = people.filter(p=>(!role || p.role===role) && [p.org_name,p.name,p.email].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="sheet">
    <div className="tools">
      <label>Search accounts<input className="control" type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      <label>Role<select className="control" value={role} onChange={e=>filter(e.target.value)}>
        <option value="">All users</option><option value="donor">Donors</option><option value="ngo">NGOs</option><option value="admin">Administrators</option>
      </select></label>
    </div>
    {rows.map(person=><Contact key={person.id} person={person} reload={reload}/>)}
    {!rows.length && <p>No matching accounts.</p>}
  </section>;
}
