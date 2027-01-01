import ReportButton from "../reports/ReportButton";
import { useRef,useState } from "react";
import { Link,useSearchParams } from "react-router-dom";
import useTripData from "../../../hooks/useTripData";
import { mutateTrip } from "../../../services/tripsService";
import { tripId,tripTab,tripPage,myTripPath } from "../../../utils/tripRules.mjs";
import { TripBadge,TripDate,TripCapacity,TripLoad,TripPagination } from "./TripUI";
import "../../../styles/public/pages/group-outings.css";
import "../../../styles/public/pages/participation-requests.css";

function Lists({ar,tab,page}) {
    const state=useTripData(tab==="organized"?"mine":"joined",{page});
    return <>
        <header className="yt-account-welcome"><div><h1>{ar?"طلعاتي":"My outings"}</h1><p>{ar?"تابع الطلعات اللي نظمتها وطلبات الانضمام.":"Manage the outings you organize and track your join requests."}</p></div>
            <Link className="yt-trip-button" to="/outings/new">{ar?"＋ أنشئ طلعة":"＋ Create an outing"}</Link></header>
        <nav className="yt-account-filters" aria-label={ar?"نوع الطلعات":"Outing type"}>{["organized","joined"].map(v=><Link key={v} className={tab===v?"active":""} aria-current={tab===v?"page":undefined} to={myTripPath(v)}>{v==="organized"?ar?"طلعات نظمتها":"Organized by me":ar?"انضممت أو طلبت الانضمام":"Joined & requested"}</Link>)}</nav>
        {!state.data?<TripLoad state={state} ar={ar}/>:state.data.items.length?<div className="yt-trip-my-list">{state.data.items.map(item=>{
            const t=tab==="organized"?item:item.trip;
            return <article className="yt-trip-my-row" key={item.id}><div><h3>{t?.title||(ar?"طلعة غير متاحة":"Outing unavailable")}</h3>
                {t&&<p>{t.location?.[ar?"name_ar":"name_en"]||t.location?.name_en||t.location?.name_ar||""} · <TripDate value={t.starts_at} ar={ar}/></p>}
                <div className="yt-trip-actions">{t&&<TripBadge status={t.status} ar={ar}/>}
                    {tab==="joined"&&<TripBadge status={item.status} ar={ar}/>}
                    {tab==="organized"&&["open","full"].includes(t?.status)&&new Date(t.starts_at)>new Date()&&Number(t?.pending_participants_count)>0&&<span className="yt-trip-badge status-pending">{t.pending_participants_count} {ar?"طلبات بانتظارك":"pending requests"}</span>}</div></div>
                <div className="yt-trip-actions">{t&&<Link className="yt-trip-button outline compact" to={`/outings/${t.id}`}>{ar?"عرض الطلعة":"View outing"}</Link>}
                    {t&&tab==="organized"&&<Link className="yt-trip-button compact" to={`/account/outings/${t.id}`}>{ar?"إدارة الطلبات":"Manage requests"}</Link>}</div></article>;
        })}</div>:<div className="yt-trip-empty"><h3>{ar?"لا توجد طلعات هنا بعد":"No outings here yet"}</h3><p>{ar?"اكتشف طلعة أو أنشئ واحدة.":"Discover or create an outing to get started."}</p><Link className="yt-trip-button" to="/outings">{ar?"اكتشف الطلعات":"Find outings"}</Link></div>}
        {state.data&&<TripPagination data={state.data} page={page} ar={ar} to={p=>myTripPath(tab,p)}/>}
    </>;
}
function Participants({trip,ar,page,busy,change}) {
    const state=useTripData("participants",{id:trip.id,page});
    return <section className="yt-trip-panel"><div className="yr-head"><div><h2>{ar?"طلبات الانضمام":"Join requests"}</h2><p>{ar?"راجع الطلبات الواردة. لا يشغل الطلب مقعداً حتى تقبله.":"Review incoming requests. A spot is reserved only when you accept."}</p></div><button className="yt-trip-button outline compact" disabled={busy} onClick={state.refresh}>{ar?"تحديث":"Refresh"}</button></div><TripCapacity trip={trip} ar={ar}/>
        {!state.data?<TripLoad state={state} ar={ar}/>:state.data.items.length?<div className="yt-trip-requests">{state.data.items.map(item=>{
            const name=[item.user?.first_name,item.user?.last_name].filter(Boolean).join(" ");
            return <article className="yt-trip-request" key={item.id}><div><strong>{name||(ar?"مشارك":"Participant")}</strong>{item.message&&<p>{item.message}</p>}<ReportButton ar={ar} type="user" id={item.user?.id} name={name} label={ar?"الإبلاغ عن المشارك":"Report participant"}/></div>
                <div className="yt-trip-actions"><TripBadge status={item.status} ar={ar}/>{trip.can_decide&&item.status==="pending"&&<>
                    <button type="button" className="yt-trip-button outline compact yr-decline" disabled={busy} onClick={()=>change("decide",{status:"rejected"},item.id)}>{ar?"رفض":"Decline"}</button>
                    <button type="button" className="yt-trip-button compact" disabled={busy||Number(trip.remaining_seats)<=0} onClick={()=>change("decide",{status:"accepted"},item.id)}>{ar?"قبول":"Accept"}</button></>}</div></article>;
        })}</div>:<p>{ar?"لا توجد طلبات انضمام في هذه الصفحة.":"No join requests on this page."}</p>}
        {state.data&&<TripPagination data={state.data} page={page} ar={ar} to={p=>`/account/outings/${trip.id}?page=${p}`}/>}
    </section>;
}
function Manage({ar,id,page}) {
    const state=useTripData("detail",{id,customer:true});
    const [notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState("");
    const lock=useRef(false);
    async function change(action,payload={},participantId){
        if(lock.current)return;lock.current=true;setBusy(true);setNotice("");
        try{await mutateTrip(action,id,payload,participantId);setNotice(action==="decide"?(payload.status==="accepted"?(ar?"تم قبول طلب الانضمام.":"Join request accepted."):(ar?"تم رفض طلب الانضمام.":"Join request declined.")):(ar?"تم تحديث الطلعة.":"Outing updated."));setConfirm("");}
        catch{setNotice(ar?"تعذر تأكيد التحديث. راجع الحالة وحاول مجدداً.":"Unable to confirm the update. Review the current status and try again.");}
        finally{lock.current=false;setBusy(false);state.refresh();}
    }
    if(!state.data)return <TripLoad state={state} ar={ar}/>;
    const trip=state.data;
    if(!trip.is_organizer)return <div className="yt-trip-empty"><p>{ar?"هذه الصفحة مخصصة لمنظم الطلعة.":"Only the organizer can manage this outing."}</p><Link className="yt-trip-button outline" to="/account/outings">{ar?"طلعاتي":"My outings"}</Link></div>;
    return <><header className="yt-account-welcome"><div><h1>{ar?"إدارة الطلعة":"Manage outing"}</h1><p>{trip.title}</p></div><Link className="yt-trip-button outline" to="/account/outings">{ar?"طلعاتي":"My outings"}</Link></header>
        {notice&&<p className="yt-trip-notice" role="status">{notice}</p>}
        <section className="yt-trip-panel"><div className="yt-trip-actions"><TripBadge status={trip.status} ar={ar}/><Link className="yt-trip-button outline compact" to={`/outings/${id}`}>{ar?"عرض الطلعة":"View outing"}</Link></div><p><TripDate value={trip.starts_at} ar={ar}/></p></section>
        <Participants trip={trip} ar={ar} page={page} busy={busy} change={change}/>
        <section className="yt-trip-panel"><h2>{ar?"إعدادات الطلعة":"Outing settings"}</h2>
            <p>{trip.can_edit?ar?"يمكن تعديل الطلعة ما دام لا توجد طلبات نشطة.":"You can edit the outing while there are no active requests.":ar?"التعديل غير متاح حسب حالة الطلعة والطلبات.":"Editing is unavailable under the current status and requests."}</p>
            <div className="yt-trip-actions">{trip.can_edit&&<Link className="yt-trip-button outline" to={`/outings/${id}/edit`}>{ar?"تعديل الطلعة":"Edit outing"}</Link>}
                {trip.can_cancel&&<button className="yt-trip-button outline" disabled={busy} onClick={()=>setConfirm("cancel")}>{ar?"إلغاء الطلعة":"Cancel outing"}</button>}
                {trip.can_complete&&<button className="yt-trip-button" disabled={busy} onClick={()=>setConfirm("complete")}>{ar?"إكمال الطلعة":"Mark completed"}</button>}</div>
            {confirm&&((confirm==="cancel"&&trip.can_cancel)||(confirm==="complete"&&trip.can_complete))&&<div className="yt-trip-confirm" role="group" aria-label={ar?"تأكيد العملية":"Confirm action"}>
                <p>{confirm==="cancel"?ar?"هل تريد إلغاء الطلعة ورفض الطلبات المعلقة؟":"Cancel the outing and decline pending requests?":ar?"هل تريد إنهاء الطلعة وإغلاق الطلبات المعلقة؟":"Mark this outing completed and close pending requests?"}</p>
                <div className="yt-trip-actions"><button className="yt-trip-button" disabled={busy} onClick={()=>change(confirm)}>{ar?"تأكيد":"Confirm"}</button><button className="yt-trip-button outline" disabled={busy} onClick={()=>setConfirm("")}>{ar?"رجوع":"Go back"}</button></div></div>}
        </section>
    </>;
}
export default function MyOutings({ar,id}) {
    const [params]=useSearchParams(),tab=tripTab(params.get("tab")),page=tripPage(params.get("page"));
    if(id&&!tripId(id))return <div className="yt-trip-empty">{ar?"الطلعة غير متاحة":"Outing unavailable"}</div>;
    return id?<Manage key={`${id}:${page}`} ar={ar} id={id} page={page}/>:<Lists key={`${tab}:${page}`} ar={ar} tab={tab} page={page}/>;
}
