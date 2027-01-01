import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useState } from "react";
import { CalendarDays, Layers, Eye, RotateCcw } from "lucide-react";
import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogName, catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { bookingText, slotFilterError, makeSlotParams, capacityDisplay } from "../../utils/adminBookingPresentation.mjs";
import { formatDate, formatMoney, formatLabel } from "../../utils/bookingRules";
import { getOperationsRecords } from "../../services/adminOperationsService";
import { getApiError } from "../../utils/management";

const initialFilters = { search:"",service_id:"",status:"",date_from:"",date_to:"" };

function SlotDetails({slot,language,onClose}) {
    const t = text => bookingText(language,text);
    const rows = [
        ["ID",slot.id],["Service",catalogName(slot.service,language)],["Business",catalogName(slot.service?.business,language)],
        ["Starts At",formatDate(slot.starts_at)],["Ends At",formatDate(slot.ends_at)],
        ["Configured Capacity",capacityDisplay(slot.capacity)],["Effective Capacity",capacityDisplay(slot.effective_capacity)],
        ["Occupied Quantity",capacityDisplay(slot.occupied_quantity)],["Remaining Capacity",capacityDisplay(slot.remaining_capacity)],
        ["Price Override",formatMoney(slot.price_override)],["Status",t(formatLabel(slot.status))]
    ];
    return <ManagementModal language={language} title={t("Slot Details")} onClose={onClose} large>
        {close => <><div className="modal-body">
            {rows.map(([label,value]) => <div className="management-detail-row" key={label}><strong>{t(label)}</strong><span>{value ?? "—"}</span></div>)}
            <p className="text-muted mt-3">{t("Remaining capacity is a capacity snapshot, not a guarantee of bookability.")}</p>
        </div><div className="modal-footer"><button type="button" className="management-secondary-btn" onClick={close}>{t("Close")}</button></div></>}
    </ManagementModal>;
}

export default function AdminAvailability() {
    const { language }=useAdminCatalogLanguage();
    const t=text=>bookingText(language,text);
    const [filters,setFilters]=useState(initialFilters);
    const [page,setPage]=useState(1);
    const [perPage,setPerPage]=useState(10);
    const [version,setVersion]=useState(0);
    const [pagination,setPagination]=useState(null);
    const [error,setError]=useState("");
    const [loading,setLoading]=useState(true);
    const [selected,setSelected]=useState(null);
    const invalid=slotFilterError(filters);
    useEffect(()=>{
        if(invalid)return;
        const controller=new AbortController();
        const timer=setTimeout(async()=>{
            try {
                const data=await getOperationsRecords("availability",makeSlotParams(filters,page,perPage),controller.signal);
                if(controller.signal.aborted)return;
                if(page>data.last_page){setPage(Math.max(1,data.last_page));return;}
                setPagination(data);setError("");setLoading(false);
            } catch(requestError){
                if(controller.signal.aborted)return;
                setError(getApiError(requestError));setLoading(false);
            }
        },350);
        return()=>{clearTimeout(timer);controller.abort();};
    },[filters,page,perPage,version,invalid]);
    function refresh(){setLoading(true);setError("");setVersion(v=>v+1);}
    function change(name,value){setFilters(previous=>({...previous,[name]:value}));setPage(1);refresh();}
    function reset(){setFilters({...initialFilters});setPage(1);refresh();}
    const rows=pagination?.data??[];
    const blocked=loading||Boolean(error||invalid);
    const message=invalid|| (loading?"Loading slots...":error?"Unable to load slots.":rows.length?"":"No slots found.");
    return <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
        <header className="management-header">
            <div><h1>{t("Availability Slots")}</h1><p>{t("Monitor scheduled slots and capacity.")}</p></div>
            
        </header>
        <div className="dashboard-statistics">
            <DashboardStatCard label={t("Matching Slots")} value={blocked?0:pagination?.total??0} icon={CalendarDays} color="green" description={t("Matching slots across all pages")}/>
            <DashboardStatCard label={t("Current Page")} value={blocked?0:rows.length} icon={Layers} color="gold" description={t("Slots on this page")}/>
        </div>
        <section className="management-card">
            <div className="management-filters">
                <input className="form-control" type="search" maxLength={200} value={filters.search} aria-label={t("Search service or business")} placeholder={t("Search service or business...")} onChange={e=>change("search",e.target.value)}/>
                <input className="form-control" inputMode="numeric" maxLength={18} value={filters.service_id} aria-label={t("Service ID")} placeholder={t("Service ID")} onChange={e=>change("service_id",e.target.value)}/>
                <select className="form-select" aria-label={t("Slot status")} value={filters.status} onChange={e=>change("status",e.target.value)}>
                    <option value="">{t("All Statuses")}</option>
                    {["available","blocked","closed"].map(status=><option value={status} key={status}>{t(formatLabel(status))}</option>)}
                </select>
                <label className="booking-date-filter">{t("From (Jordan time)")}<input className="form-control" type="date" value={filters.date_from} max={filters.date_to||undefined} onChange={e=>change("date_from",e.target.value)}/></label>
                <label className="booking-date-filter">{t("To (Jordan time)")}<input className="form-control" type="date" value={filters.date_to} min={filters.date_from||undefined} onChange={e=>change("date_to",e.target.value)}/></label>
                <select className="form-select" aria-label={t("Records per page")} value={perPage} onChange={e=>{setPerPage(catalogPageSize(e.target.value));setPage(1);refresh();}}>
                    {catalogPageSizes.map(size=><option value={size} key={size}>{size}</option>)}
                </select>
                <button type="button" className="management-secondary-btn" onClick={reset}><RotateCcw size={16}/>{t("Reset")}</button>
            </div>
            {error&&!invalid&&<div className="alert alert-danger" role="alert">{t(error)} <button type="button" className="management-secondary-btn" onClick={refresh}>{t("Retry")}</button></div>}
            <div className="table-responsive"><CompactDashboardTable primaryColumns={[1, 2, 3, 7, 8]} className="table management-table" aria-busy={loading&&!invalid}>
                <thead><tr>{["ID","Service","Business","Starts At","Ends At","Effective Capacity","Occupied Quantity","Remaining Capacity","Status","Actions"].map(label=><th key={label} scope="col">{t(label)}</th>)}</tr></thead>
                <tbody>{message?<tr><td colSpan={10} className="text-center py-4" role="status">{t(message)}</td></tr>:rows.map(slot=><tr key={slot.id}>
                    <td>{slot.id}</td><td>{catalogName(slot.service,language)??"—"}</td><td>{catalogName(slot.service?.business,language)??"—"}</td>
                    <td>{formatDate(slot.starts_at)}</td><td>{formatDate(slot.ends_at)}</td>
                    <td>{capacityDisplay(slot.effective_capacity)}</td><td>{capacityDisplay(slot.occupied_quantity)}</td><td>{capacityDisplay(slot.remaining_capacity)}</td>
                    <td><span className={`management-badge ${slot.status==="available"?"success":slot.status==="blocked"?"warning":"neutral"}`}>{t(formatLabel(slot.status))}</span></td>
                    <td><button type="button" className="management-action-btn" title={t("View Slot")} aria-label={`${t("View Slot")} ${slot.id}`} onClick={()=>setSelected(slot)}><Eye size={16}/></button></td>
                </tr>)}</tbody>
            </CompactDashboardTable></div>
            <p className="text-muted small px-3">{t("Remaining capacity is a capacity snapshot, not a guarantee of bookability.")}</p>
            <ManagementPagination pagination={pagination} loading={blocked} onChange={next=>{setPage(next);refresh();}} language={language} entity="slots"/>
        </section>
        {selected&&<SlotDetails slot={selected} language={language} onClose={()=>setSelected(null)}/>}
    </div>;
}
