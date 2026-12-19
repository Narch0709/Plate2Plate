import {useEffect,useState} from "react";
import {api,API_URL,getToken} from "../api";
import {useAuth} from "../auth/session";

function Proof({name,label}) {
  const [url,setUrl]=useState("");
  useEffect(()=>()=>URL.revokeObjectURL(url),[url]);
  return <label className="block rounded-xl bg-paper p-4">{label}
    <input required className="control" name={name} type="file" accept="image/jpeg,image/png" onChange={e=>{
      const file=e.target.files[0];
      e.target.setCustomValidity(file?.size>5242880?"Choose an image under 5 MB":"");
      e.target.reportValidity();
      setUrl(file && e.target.validity.valid?URL.createObjectURL(file):"");
    }}/>
    {url && <img key={url} className="mt-3 max-h-52" src={url} alt={label}/>}
  </label>
}

export default function PendingApproval(){
  const {user,logout,setUser}=useAuth();
  const ngo=user.role==="ngo";
  const [row,set]=useState(null),[error,fail]=useState(""),[progress,track]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    async function refresh(){
      try{
        const result=await api("/application",{signal:controller.signal});
        if(result.state==="APPROVED") setUser(await api("/auth/me",{signal:controller.signal}));
        else set(result);
      }catch(e){if(!controller.signal.aborted)fail(e.message)}
    }
    refresh();
    const timer=setInterval(refresh,15000);
    return ()=>{clearInterval(timer);controller.abort()};
  },[setUser]);
  function send(e){
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    fail("");track(0);
    const xhr=new XMLHttpRequest();
    xhr.open("POST",API_URL+"/application");
    xhr.setRequestHeader("Authorization","Bearer "+getToken());
    xhr.responseType="json";
    xhr.upload.onprogress=e=>{if(e.lengthComputable)track(e.loaded/e.total)};
    xhr.onloadend=()=>{
      track(null);
      if(xhr.status===200)set(xhr.response);
      else fail(typeof xhr.response?.detail==="string"?xhr.response.detail:"Upload failed. Check the fields and try again.");
    };
    xhr.send(data);
  }
  return <main className="pending space-y-5">
    <button className="float-right underline" onClick={logout}>Sign out</button>
    <strong>{ngo?"NGO":"Donor"} verification</strong>
    <h1 key={row?.state} role="status">{row?.state?.replaceAll("_"," ") || (row?"Complete your application":"Checking status...")}</h1>
    {row?.reason && <p className="bg-paper p-4">{row.reason}</p>}
    {row?.state==="REJECTED" && <p>Corrections can be submitted when a reviewer reopens your application.</p>}
    {["PENDING","UNDER_REVIEW"].includes(row?.state) && <p>Documents received. This page checks for a decision every 15 seconds and opens your workspace on approval.</p>}
    {row && (!row.state || row.state==="RESUBMISSION_REQUIRED") && <form onSubmit={send}>
      <fieldset className="space-y-4 min-w-0" disabled={progress!==null}>
        <div className="application-progress" role="progressbar" aria-label="Application progress"
          aria-valuenow={Math.round(50+50*(progress??0))}>
          <span style={{transform:"scaleX("+(0.5+0.5*(progress??0))+")"}}/>
        </div>
        <p>Step 2 of 2 ? Operating details and proof</p>
        {Object.entries({contact:ngo?"Authorized representative":"Contact name",organisation:ngo?"Registered NGO name":"Individual or business name",category:ngo?"NGO registration reference":"Organisation type or Individual",phone:"Phone",address:"Operating address and city"}).map(([name,label])=>
          <label className="block" key={name}>{label}<input required className="control" name={name} defaultValue={row[name]??({contact:user.name,organisation:user.org_name})[name]}/></label>)}
        <label className="block">Proof type<select className="control" name="kind"><option>PAN</option><option>Driving licence</option>{!ngo&&<option>Business proof</option>}</select></label>
        <p className="text-sm">JPEG or PNG up to 5 MB and 16 MP each. Mask unrelated numbers. Do not upload Aadhaar. Images are removed after a decision.</p>
        <Proof name="identity" label={ngo?"Representative identification":"Verification image"}/>
        {ngo&&<Proof name="certificate" label="NGO registration certificate"/>}
        <button aria-busy={progress!==null} className="action-btn">{progress===null?"Submit for review":"Uploading "+Math.round(progress*100)+"%"}</button>
      </fieldset>
    </form>}
    {error&&<p role="alert" className="text-danger">{error}</p>}
  </main>
}
