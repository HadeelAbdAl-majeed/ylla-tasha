import { useEffect, useState } from "react";
import { Eye, Layers, ShieldCheck, RotateCcw } from "lucide-react";
import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import OperationsActionModal from "../../components/management/OperationsActionModal";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { outingText, outingStatuses, planTypes, outingIds, outingFilterError, makeOutingParams } from "../../utils/adminOutingPresentation.mjs";
import { modules, label, actionOptions, badgeColor } from "../../utils/adminOperationsRules";
import { formatDate, formatMoney } from "../../utils/bookingRules";
import { getOperationsRecords } from "../../services/adminOperationsService";
import { getApiError } from "../../utils/management";

function Value({record,field,format,t,language}) {
    const value=record[field];
    if(field==="location")return (language==="ar"?value?.name_ar||value?.name_en:value?.name_en||value?.name_ar)??"—";
    if(value==null||value==="")return "—";
    if(format==="date")return formatDate(value);
    if(format==="badge")return <span className={`badge text-bg-${badgeColor(value)}`}>{t(label(value))}</span>;
    if(format==="money")return formatMoney(value);
    if(format==="label")return t(label(value));
    return String(value);
}

export default function AdminOutingPlanner({kind}) {
    const config=kind==="trips"?{
        ...modules[kind],
        columns:[["id","ID"],["title","Trip"],["location","Location"],["starts_at","Starts At","date"],["accepted_participants_count","Accepted Participants"],["max_participants","Maximum Participants"],["pending_participants_count","Pending Requests"],["estimated_cost","Estimated Cost","money"],["status","Status","badge"]],
        details:[...modules[kind].details,["organizer_id","Organizer ID"],["location_id","Location ID"]],
    }:{
        ...modules[kind],
        columns:[["id","ID"],["location","Location"],["plan_type","Plan Type","label"],["language","Language","label"],["estimated_total","Estimated Total","money"],["status","Status","badge"],["created_at","Created At","date"]],
        details:[["location_id","Location ID"]],
    };
    const {language,toggleLanguage}=useAdminCatalogLanguage();
    const t=text=>outingText(language,text);
    const [filters,setFilters]=useState({});
    const [page,setPage]=useState(1);
    const [perPage,setPerPage]=useState(10);
    const [version,setVersion]=useState(0);
    const [pagination,setPagination]=useState(null);
    const [loading,setLoading]=useState(true);
    const [error,setError]=useState("");
    const [success,setSuccess]=useState("");
    const [selected,setSelected]=useState(null);
    const [action,setAction]=useState(null);
    const invalid=outingFilterError(kind,filters);
    useEffect(()=>{
        if(invalid)return;
        const controller=new AbortController();
        const timer=setTimeout(async()=>{
            try{
                const data=await getOperationsRecords(kind,makeOutingParams(kind,filters,page,perPage),controller.signal);
                if(controller.signal.aborted)return;
                if(page>data.last_page){setPage(Math.max(1,data.last_page));return;}
                setPagination(data);setError("");setLoading(false);
            }catch(requestError){
                if(controller.signal.aborted)return;
                setError(getApiError(requestError,"Unable to load records."));setLoading(false);
            }
        },350);
        return()=>{clearTimeout(timer);controller.abort();};
    },[kind,filters,page,perPage,version,invalid]);
    function refresh(){setLoading(true);setError("");setVersion(v=>v+1);}
    function change(name,value){setFilters(previous=>({...previous,[name]:value}));setPage(1);setSuccess("");refresh();}
    function reset(){setFilters({});setPage(1);setSuccess("");refresh();}
    const rows=pagination?.data??[];
    const blocked=loading||Boolean(error||invalid);
    const message=invalid||(loading?"Loading records...":error?"Unable to load records.":rows.length?"":"No records found.");
    const choices=[["status","All Statuses",outingStatuses[kind]],...(kind==="ai-plans"?[["plan_type","All Plan Types",planTypes],["language","All Languages",["en","ar"]]]:[])];
    return <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
        <header className="management-header">
            <div><h1>{t(config.title)}</h1><p>{t(config.description)}</p></div>
            <button type="button" className="management-secondary-btn" onClick={toggleLanguage}>{language==="ar"?"English":"العربية"}</button>
        </header>
        <div className="dashboard-statistics">
            <DashboardStatCard label={t("Matching Records")} value={blocked?0:pagination?.total??0} icon={ShieldCheck} color="green" description={t("Across all matching pages")}/>
            <DashboardStatCard label={t("Current Page")} value={blocked?0:rows.length} icon={Layers} color="gold" description={t("Records on this page")}/>
        </div>
        {success&&<div className="alert alert-success" role="status">{t(success)}</div>}
        <section className="management-card">
            {kind==="ai-plans"&&<p className="text-muted small mb-3">{t("Private prompts and plan contents are not available here.")}</p>}
            <div className="management-filters">
                {kind==="trips"&&<input className="form-control" type="search" maxLength={200} value={filters.search??""} aria-label={t("Search trip title")} placeholder={t("Search trip title")} onChange={e=>change("search",e.target.value)}/>}
                {outingIds[kind].map(key=>{
                    const heading=({location_id:"Location ID",organizer_id:"Organizer ID"})[key];
                    return <input key={key} className="form-control" inputMode="numeric" maxLength={18} value={filters[key]??""} aria-label={t(heading)} placeholder={t(heading)} onChange={e=>change(key,e.target.value)}/>;
                })}
                {choices.map(([name,heading,options])=><select key={name} className="form-select" value={filters[name]??""} aria-label={t(heading)} onChange={e=>change(name,e.target.value)}>
                    <option value="">{t(heading)}</option>
                    {options.map(option=><option key={option} value={option}>{t(label(option))}</option>)}
                </select>)}
                <select className="form-select" aria-label={t("Records per page")} value={perPage} onChange={e=>{setPerPage(catalogPageSize(e.target.value));setPage(1);refresh();}}>
                    {catalogPageSizes.map(size=><option value={size} key={size}>{size}</option>)}
                </select>
                <button type="button" className="management-secondary-btn" onClick={reset}><RotateCcw size={16}/>{t("Reset")}</button>
                <button type="button" className="management-secondary-btn" disabled={Boolean(invalid)} onClick={refresh}>{t("Refresh")}</button>
            </div>
            {error&&!invalid&&<div className="alert alert-danger" role="alert">{t(error)} <button type="button" className="management-secondary-btn" onClick={refresh}>{t("Retry")}</button></div>}
            <div className="table-responsive"><table className="table management-table align-middle" aria-busy={loading&&!invalid}>
                <thead><tr>{config.columns.map(([field,heading])=><th key={field} scope="col">{t(heading)}</th>)}<th scope="col">{t("Actions")}</th></tr></thead>
                <tbody>{message?<tr><td colSpan={config.columns.length+1} className="text-center py-4" role="status">{t(message)}</td></tr>:rows.map(record=><tr key={record.id}>
                    {config.columns.map(([field,,format])=><td key={field}><div className="text-break" style={{maxWidth:field==="title"?"240px":undefined,overflowWrap:"anywhere"}}><Value record={record} field={field} format={format} t={t} language={language}/></div></td>)}
                    <td><div className="d-flex gap-2">
                        <button type="button" className="management-action-btn" aria-label={`${t("View Details")} ${record.id}`} title={t("View Details")} onClick={()=>setSelected(record)}><Eye size={16}/></button>
                        {actionOptions(kind,record).length>0&&<button type="button" className="management-action-btn" aria-label={`${t("Cancel Trip")} ${record.id}`} title={t("Cancel Trip")} onClick={()=>setAction(record)}><ShieldCheck size={16}/></button>}
                    </div></td>
                </tr>)}</tbody>
            </table></div>
            <ManagementPagination pagination={blocked?null:pagination} loading={blocked} onChange={next=>{setPage(next);refresh();}} language={language}/>
        </section>
        {selected&&<ManagementModal language={language} title={`${t("View Details")} — #${selected.id}`} onClose={()=>setSelected(null)} large>
            {close=><><div className="modal-body">
                {[...config.columns,...config.details].map(([field,heading,format])=><div key={field} className="management-detail-row"><strong>{t(heading)}</strong><span style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}><Value record={selected} field={field} format={format} t={t} language={language}/></span></div>)}
            </div><div className="modal-footer"><button type="button" className="management-secondary-btn" onClick={close}>{t("Close")}</button>
                {actionOptions(kind,selected).length>0&&<button type="button" className="btn btn-success" onClick={()=>{setAction(selected);setSelected(null);}}>{t("Cancel Trip")}</button>}
            </div></>}
        </ManagementModal>}
        {action&&<OperationsActionModal kind={kind} record={action} language={language} onClose={()=>{setAction(null);refresh();}} onSuccess={()=>{setAction(null);setSuccess("Administrative decision saved successfully.");refresh();}}/>}
    </div>;
}
