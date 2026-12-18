import { useState } from "react";
import { UserRound } from "lucide-react";
import Icon from "../../components/Icon";
import { api } from "../../api";

export default function Assignment({claim, refresh}) {
  const [message, notify] = useState("");
  const [busy, pending] = useState(false);
  async function save(event) {
    event.preventDefault();
    const volunteer = new FormData(event.currentTarget).get("volunteer").trim() || null;
    pending(true);
    try {
      await api("/claims/"+claim.id+"/volunteer", {method:"PUT",body:{volunteer}});
      refresh();
      notify(volunteer ? "Volunteer assigned." : "Assignment removed.");
    } catch (e) {notify(e.message);} finally {pending(false);}
  }
  return <form className="my-4 text-sm" onSubmit={save}>
    <label><Icon glyph={UserRound}/> Volunteer name visible to donor
      <input className="control" name="volunteer" maxLength={100} defaultValue={claim.volunteer || ""} key={claim.volunteer} placeholder="Leave blank to unassign" />
    </label>
    <button disabled={busy} className="mt-2 text-brand underline">Save assignment</button>
    <p role="status">{message}</p>
  </form>;
}
