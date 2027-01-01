import { useEffect,useRef,useState } from "react";
import { readGuideData,writeGuideData } from "../../services/localGuideService";

export default function AdminLocalGuides() {
    const [state,setState]=useState({status:"loading",data:null}),[page,setPage]=useState(1),[version,setVersion]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState("");
    const [notes,setNotes]=useState({});const lock=useRef(false);
    useEffect(()=>{
        const controller=new AbortController();
        readGuideData("admin/local-guides",{page},controller.signal).then(data=>{if(!controller.signal.aborted)setState({status:"ready",data});}).catch(()=>{if(!controller.signal.aborted)setState({status:"error",data:null});});
        return ()=>controller.abort();
    },[page,version]);
    async function review(id,status) {
        if(lock.current)return;
        if(status==="rejected"&&!notes[id]?.trim()){setError("Enter a reason for rejection.");return;}
        lock.current=true;setBusy(true);setError("");
        try{await writeGuideData("admin/local-guides/"+id,"patch",{status,review_note:notes[id]||null});setVersion(v=>v+1);}
        catch{setError("Unable to confirm the decision. Refresh and check the application.");}
        finally{lock.current=false;setBusy(false);}
    }
    return <section className="card p-4"><h2>Local guide applications</h2><p>Review regional knowledge and profile suitability. Approval does not attest to a tourism licence.</p>{error&&<p role="alert" className="text-danger">{error}</p>}
        {state.status==="loading"?<p>Loading…</p>:state.status==="error"?<button className="btn btn-outline-secondary" onClick={()=>setVersion(v=>v+1)}>Retry</button>:state.data.data.length?state.data.data.map(g=><article key={g.id} className="border rounded p-3 mb-3"><h3 className="h5">{g.title}</h3><p>{g.user?.first_name} {g.user?.last_name} · {g.location?.name_en} · {g.languages}</p><p>{g.bio}</p><p>Meeting point: {g.meeting_point} · {g.duration_minutes} min · up to {g.max_people} guests · JOD {g.price_per_person}/person</p><p>Status: <strong>{g.status}</strong></p>{g.status==="pending"&&<><label className="form-label" htmlFor={"guide-note-"+g.id}>Review note</label><textarea id={"guide-note-"+g.id} className="form-control mb-2" maxLength={1000} value={notes[g.id]||""} onChange={e=>setNotes(n=>({...n,[g.id]:e.target.value}))}/><div className="d-flex gap-2"><button className="btn btn-success" disabled={busy} onClick={()=>review(g.id,"approved")}>Approve profile</button><button className="btn btn-outline-danger" disabled={busy} onClick={()=>review(g.id,"rejected")}>Reject</button></div></>}</article>):<p>No guide applications.</p>}
        {state.data?.last_page>1&&<div className="d-flex gap-2 align-items-center"><button className="btn btn-outline-secondary" disabled={page<=1} onClick={()=>setPage(n=>n-1)}>Previous</button>{page} / {state.data.last_page}<button className="btn btn-outline-secondary" disabled={page>=state.data.last_page} onClick={()=>setPage(n=>n+1)}>Next</button></div>}
    </section>;
}
