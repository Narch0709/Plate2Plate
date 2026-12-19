import {useState,useEffect} from "react";
import Modal from "../../components/Modal";
import {api,API_URL,getToken} from "../../api";

export default function Review({rows,reload}){
  const [filter,choose]=useState("Open"),[role,scope]=useState("All");
  const [message,tell]=useState(""),[busy,wait]=useState(false),[url,show]=useState("");
  useEffect(()=>()=>URL.revokeObjectURL(url),[url]);
  async function act(row,action,reason=""){
    wait(true);tell("");
    const path="/admin/applications/"+row.id;
    try{
      if(["identity","certificate"].includes(action)){
        const res=await fetch(API_URL+path+"/"+action,{headers:{Authorization:"Bearer "+getToken()},cache:"no-store"});
        if(!res.ok)throw Error("Preview unavailable");
        show(URL.createObjectURL(await res.blob()));
      }else{
        await api(path+"?action="+action,{method:"POST",form:{reason}});
        tell("Saved decision for "+row.organisation);
        reload();
      }
    }catch(e){tell(e.message)}finally{wait(false)}
  }
  const matches=rows.filter(r=>(role==="All"||role===r.role)&&(filter==="Open"?["PENDING","UNDER_REVIEW"].includes(r.state):r.state===filter));
  return <section className="sheet space-y-4">
    <div className="tools">
      <label>Applications<select className="control" onChange={e=>choose(e.target.value)}>{["Open","APPROVED","REJECTED","RESUBMISSION_REQUIRED"].map(a=><option key={a} value={a}>{a.replaceAll("_"," ")}</option>)}</select></label>
      <label>Role<select className="control" onChange={e=>scope(e.target.value)}><option>All</option><option value="donor">Donors</option><option value="ngo">NGOs</option></select></label>
    </div>
    <p role="status">{message}</p>
    {!matches.length&&<p>No matching applications.</p>}
    {matches.map(r=><fieldset disabled={busy} key={r.id+r.state} className="review space-y-3">
      <div className="tools"><strong className="grow">{r.organisation} / {r.role}</strong><span className="status-chip">{r.state.replaceAll("_"," ")}</span></div>
      <p>{r.category} ? {new Date(r.submitted).toLocaleString()} ? {r.kind}{r.role==="ngo"?" + NGO certificate":""}</p>
      <p>{r.contact} ? {r.email} ? {r.phone}<br/>{r.address}</p>
      {r.reason&&<p>{r.reason}</p>}
      {r.state==="PENDING"&&<button className="action-btn" onClick={()=>act(r,"UNDER_REVIEW")}>Start review</button>}
      {r.state==="UNDER_REVIEW"&&<div className="tools">
        <button className="underline" onClick={()=>act(r,"identity")}>View {r.kind}</button>
        {r.role==="ngo"&&<button className="underline" onClick={()=>act(r,"certificate")}>View certificate</button>}
        <button className="action-btn" onClick={()=>act(r,"APPROVED")}>Approve</button>
      </div>}
      {["UNDER_REVIEW","REJECTED"].includes(r.state)&&<form className="tools" onSubmit={e=>{
        e.preventDefault();act(r,e.nativeEvent.submitter.value,e.currentTarget.elements.reason.value)
      }}>
        <input required maxLength={300} name="reason" placeholder="Reason shown to applicant - omit ID numbers" className="control"/>
        <button value="RESUBMISSION_REQUIRED">Request corrections</button>
        {r.state!=="REJECTED"&&<button className="text-danger" value="REJECTED">Reject</button>}
      </form>}
      <button className="underline" onClick={()=>act(r,r.disabled?"enable":"disable")}>{r.disabled?"Restore":"Disable"} account</button>
    </fieldset>)}
    {url&&<Modal title="Private document" close={()=>show("")}><div className="bg-white p-4"><button onClick={()=>show("")}>Close preview</button><img className="max-h-[75vh]" src={url} alt="Verification document"/></div></Modal>}
  </section>
}
