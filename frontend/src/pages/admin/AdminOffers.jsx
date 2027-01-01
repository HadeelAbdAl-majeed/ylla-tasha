import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useState } from "react";
import { Tag, Layers, Eye, RotateCcw } from "lucide-react";
import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogName, catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { adminOfferText, adminOfferName, adminOfferTypes, adminOfferStatuses, adminDiscountTypes, adminOfferPeriods, offerFilterError, makeAdminOfferParams, offerUsage } from "../../utils/adminOfferPresentation.mjs";
import { formatDate, formatMoney, formatLabel } from "../../utils/bookingRules";
import { getOperationsRecords } from "../../services/adminOperationsService";
import { getApiError } from "../../utils/management";

const initialFilters={search:"",business_id:"",status:"",offer_type:"",discount_type:"",period:""};

function discount(offer) {
    return offer.discount_type==="percentage"
        ? `${offer.discount_value}%`
        : formatMoney(offer.discount_value);
}
function OfferDetails({offer,language,onClose}) {
    const t=text=>adminOfferText(language,text);
    const usage=offerUsage(offer);
    const fields=[
        ["ID",offer.id],["English Title",offer.title_en],["Arabic Title",offer.title_ar],
        ["Business",catalogName(offer.business,language)],
        ["Service",offer.service_id===null?t("All eligible services"):catalogName(offer.service,language)],
        ["Offer Type",t(formatLabel(offer.offer_type))],["Discount Type",t(formatLabel(offer.discount_type))],
        ["Discount",discount(offer)],["Minimum Quantity",offer.minimum_quantity],
        ["Recorded Status",t(formatLabel(offer.status))],["Period",t(formatLabel(offer.period_state))],
        ["Starts At",formatDate(offer.starts_at)],["Ends At",formatDate(offer.ends_at)],
        ["Usage Limit",usage.unlimited?t("Unlimited"):usage.limit],
        ["Used Bookings",usage.used],["Remaining Uses",usage.unlimited?t("Unlimited"):usage.remaining],
        ["English Description",offer.description_en],["Arabic Description",offer.description_ar],
    ];
    return <ManagementModal language={language} title={t("Offer Details")} onClose={onClose} large>
        {close=><><div className="modal-body">
            {fields.map(([label,value])=><div key={label} className="management-detail-row"><strong>{t(label)}</strong><span style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>{value==null||value===""?"—":value}</span></div>)}
            <p className="text-muted mt-3">{t("Usage counts bookings, not guest quantities.")}</p>
        </div><div className="modal-footer"><button type="button" className="management-secondary-btn" onClick={close}>{t("Close")}</button></div></>}
    </ManagementModal>;
}
export default function AdminOffers() {
    const { language }=useAdminCatalogLanguage();
    const t=text=>adminOfferText(language,text);
    const [filters,setFilters]=useState(initialFilters);
    const [page,setPage]=useState(1);
    const [perPage,setPerPage]=useState(10);
    const [version,setVersion]=useState(0);
    const [pagination,setPagination]=useState(null);
    const [error,setError]=useState("");
    const [loading,setLoading]=useState(true);
    const [selected,setSelected]=useState(null);
    const invalid=offerFilterError(filters);
    useEffect(()=>{
        if(invalid)return;
        const controller=new AbortController();
        const timer=setTimeout(async()=>{
            try{
                const data=await getOperationsRecords("offers",makeAdminOfferParams(filters,page,perPage),controller.signal);
                if(controller.signal.aborted)return;
                if(page>data.last_page){setPage(Math.max(1,data.last_page));return;}
                setPagination(data);setError("");setLoading(false);
            }catch(requestError){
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
    const message=invalid||(loading?"Loading offers...":error?"Unable to load offers.":rows.length?"":"No offers found.");
    const choices=[
        ["status","All Statuses",adminOfferStatuses],["offer_type","All Offer Types",adminOfferTypes],
        ["discount_type","All Discount Types",adminDiscountTypes],["period","All Periods",adminOfferPeriods],
    ];
    return <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
        <header className="management-header">
            <div><h1>{t("Offers Management")}</h1><p>{t("Monitor offer terms, periods and usage limits.")}</p></div>
            
        </header>
        <div className="dashboard-statistics">
            <DashboardStatCard label={t("Matching Offers")} value={blocked?0:pagination?.total??0} icon={Tag} color="green" description={t("Matching offers across all pages")}/>
            <DashboardStatCard label={t("Current Page")} value={blocked?0:rows.length} icon={Layers} color="gold" description={t("Offers on this page")}/>
        </div>
        <section className="management-card">
            <div className="management-filters">
                <input className="form-control" type="search" maxLength={200} value={filters.search} aria-label={t("Search offer or business")} placeholder={t("Search offer or business...")} onChange={e=>change("search",e.target.value)}/>
                <input className="form-control" inputMode="numeric" maxLength={18} value={filters.business_id} aria-label={t("Business ID")} placeholder={t("Business ID")} onChange={e=>change("business_id",e.target.value)}/>
                {choices.map(([name,label,options])=><select className="form-select" key={name} aria-label={t(label)} value={filters[name]} onChange={e=>change(name,e.target.value)}>
                    <option value="">{t(label)}</option>
                    {options.map(option=><option key={option} value={option}>{t(formatLabel(option))}</option>)}
                </select>)}
                <select className="form-select" aria-label={t("Records per page")} value={perPage} onChange={e=>{setPerPage(catalogPageSize(e.target.value));setPage(1);refresh();}}>
                    {catalogPageSizes.map(size=><option value={size} key={size}>{size}</option>)}
                </select>
                <button type="button" className="management-secondary-btn" onClick={reset}><RotateCcw size={16}/>{t("Reset")}</button>
            </div>
            {error&&!invalid&&<div className="alert alert-danger" role="alert">{t(error)} <button type="button" className="management-secondary-btn" onClick={refresh}>{t("Retry")}</button></div>}
            <div className="table-responsive"><CompactDashboardTable primaryColumns={[1, 2, 3, 4, 7]} className="table management-table" aria-busy={loading&&!invalid}>
                <thead><tr>{["ID","Offer","Business","Discount","Ends At","Used Bookings","Remaining Uses","Recorded Status","Period","Actions"].map(label=><th key={label} scope="col">{t(label)}</th>)}</tr></thead>
                <tbody>{message?<tr><td colSpan={10} className="text-center py-4" role="status">{t(message)}</td></tr>:rows.map(offer=>{
                    const usage=offerUsage(offer);
                    return <tr key={offer.id}>
                        <td>{offer.id}</td><td><strong>{adminOfferName(offer,language)}</strong><small className="text-muted d-block">{t(formatLabel(offer.offer_type))}</small></td>
                        <td>{catalogName(offer.business,language)??"—"}</td><td>{discount(offer)}</td><td>{formatDate(offer.ends_at)}</td>
                        <td>{usage.used??"—"}</td><td>{usage.unlimited?t("Unlimited"):usage.remaining??"—"}{usage.exhausted&&<small className="text-danger d-block">{t("Exhausted")}</small>}</td>
                        <td><span className={`management-badge ${offer.status==="active"?"success":"neutral"}`}>{t(formatLabel(offer.status))}</span></td>
                        <td><span className={`management-badge ${offer.period_state==="current"?"success":offer.period_state==="upcoming"?"warning":"neutral"}`}>{t(formatLabel(offer.period_state))}</span></td>
                        <td><button type="button" className="management-action-btn" title={t("View Offer")} aria-label={`${t("View Offer")} ${offer.id}`} onClick={()=>setSelected(offer)}><Eye size={16}/></button></td>
                    </tr>;
                })}</tbody>
            </CompactDashboardTable></div>
            <p className="text-muted small px-3">{t("Validity and usage are snapshots; checkout confirms actual eligibility.")}</p>
            <ManagementPagination pagination={pagination} loading={blocked} onChange={next=>{setPage(next);refresh();}} language={language} entity="offers"/>
        </section>
        {selected&&<OfferDetails offer={selected} language={language} onClose={()=>setSelected(null)}/>}
    </div>;
}
