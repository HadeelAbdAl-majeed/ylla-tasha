import { useEffect, useState } from "react";
import { Eye, Layers } from "lucide-react";
import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { ledgerText, ledgerLabel, ledgerScope, ledgerOptions, ledgerParams, ledgerValidation } from "../../utils/adminLedgerPresentation.mjs";
import { formatMoney, formatDate } from "../../utils/adminPaymentRules";
import { getOperationsRecords } from "../../services/adminOperationsService";
import { getApiError } from "../../utils/management";

const optionFields=[["scope","Scope"],["transaction_type","Transaction Type"],["status","Status"],["direction","Direction"]];
const inputFields=[["business_id","Business ID","text"],["currency","Currency","text"],["date_from","Date From","date"],["date_to","Date To","date"]];
const heads=["ID","Business","Scope","Transaction Type","Direction","Amount","Status","Created At","Actions"];

function businessName(record,language) {
    const business=record.business;
    return (language==="ar"?business?.name_ar||business?.name_en:business?.name_en||business?.name_ar) ?? `#${record.business_id}`;
}

function LedgerDetail({record,language,onClose}) {
    const t=text=>ledgerText(language,text);
    const fields=[
        ["Business",businessName(record,language)],["Business ID",record.business_id],["Scope",t(ledgerLabel(ledgerScope(record)))],
        ["Transaction Type",t(ledgerLabel(record.transaction_type))],["Direction",t(ledgerLabel(record.direction))],
        ["Amount",formatMoney(record.amount,record.currency)],["Status",t(ledgerLabel(record.status))],
        ["Booking ID",record.booking_id],["Payment ID",record.payment_id],["Refund ID",record.refund_id],["Withdrawal ID",record.withdrawal_id],
        ["Created At",formatDate(record.created_at)],["Available At",formatDate(record.available_at)]
    ];
    return <ManagementModal title={`${t("Ledger entry")} #${record.id}`} language={language} large onClose={onClose}>
        <div className="modal-body"><dl className="row">{fields.map(([key,value])=>
            <div key={key} className="col-md-6 mb-3"><dt className="small text-muted">{t(key)}</dt><dd className="fw-semibold">{value??"—"}</dd></div>
        )}</dl><p className="text-muted small">{t("Ledger entries are read-only. Amounts are recorded values, not verified bank balances or withdrawable funds.")}</p></div>
        <div className="modal-footer"><button type="button" className="management-btn-secondary" onClick={onClose}>{t("Close")}</button></div>
    </ManagementModal>;
}

export default function AdminLedger() {
    const {language,toggleLanguage}=useAdminCatalogLanguage();
    const t=text=>ledgerText(language,text);
    const [draft,setDraft]=useState({});
    const [filters,setFilters]=useState({});
    const [page,setPage]=useState(1);
    const [size,setSize]=useState(10);
    const [version,setVersion]=useState(0);
    const [result,setResult]=useState(null);
    const [loading,setLoading]=useState(true);
    const [error,setError]=useState("");
    const [selected,setSelected]=useState(null);
    const invalid=ledgerValidation(draft);

    useEffect(()=>{
        const controller=new AbortController();
        getOperationsRecords("ledger",ledgerParams(filters,page,size),controller.signal)
            .then(data=>{
                if(controller.signal.aborted)return;
                if(page>data.last_page){setPage(Math.max(1,data.last_page));return;}
                setResult(data);setLoading(false);
            })
            .catch(err=>{
                if(controller.signal.aborted)return;
                setError(getApiError(err,"Unable to load records."));setLoading(false);
            });
        return ()=>controller.abort();
    },[filters,page,size,version]);

    function refresh(){setLoading(true);setError("");setSelected(null);setVersion(n=>n+1);}
    function apply(event){event.preventDefault();if(invalid)return;setFilters({...draft});setPage(1);refresh();}
    function reset(){setDraft({});setFilters({});setPage(1);refresh();}
    function change(key,value){setDraft(previous=>({...previous,[key]:value}));}
    const records=result?.data??[];
    const summary=result?.summary??[];
    const ready=!loading&&!error&&result!==null;

    return <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
        <header className="dashboard-header">
            <div className="dashboard-header-content"><span className="dashboard-welcome">{t("YLLA-TASHA ADMIN PORTAL")}</span><h1>{t("Financial Ledger")}</h1><p>{t("Inspect recorded financial entries without modifying balances.")}</p></div>
            <button type="button" className="management-btn-secondary" onClick={toggleLanguage}>{language==="ar"?"English":"العربية"}</button>
        </header>
        <p className="alert alert-warning">{t("Ledger entries are read-only. Amounts are recorded values, not verified bank balances or withdrawable funds.")}</p>
        {ready&&<div className="dashboard-statistics mb-4">
            <DashboardStatCard label={t("Matching records")} value={result.total} icon={Layers} color="green" description={t("Matching records")}/>
            <DashboardStatCard label={t("Current page records")} value={records.length} icon={Layers} color="gold" description={t("Current page records")}/>
        </div>}
        <section className="dashboard-card mb-4">
            <h5>{t("Record Filters")}</h5>
            <form onSubmit={apply}>
                <div className="row g-3">
                    {optionFields.map(([key,label])=><div className="col-md-3" key={key}>
                        <label className="form-label" htmlFor={`ledger-${key}`}>{t(label)}</label>
                        <select id={`ledger-${key}`} className="form-select" value={draft[key]??""} onChange={e=>change(key,e.target.value)}>
                            <option value="">{t("All")}</option>{ledgerOptions[key].map(value=><option key={value} value={value}>{t(ledgerLabel(value))}</option>)}
                        </select>
                    </div>)}
                    {inputFields.map(([key,label,type])=><div className="col-md-3" key={key}>
                        <label className="form-label" htmlFor={`ledger-${key}`}>{t(label)}</label>
                        <input className="form-control" id={`ledger-${key}`} type={type} inputMode={key==="business_id"?"numeric":undefined} maxLength={key==="currency"?3:key==="business_id"?18:undefined} value={draft[key]??""} onChange={e=>change(key,e.target.value)}/>
                    </div>)}
                    <div className="col-md-3"><label className="form-label" htmlFor="ledger-size">{t("Records per page")}</label><select className="form-select" id="ledger-size" value={size} onChange={e=>{setSize(catalogPageSize(e.target.value));setPage(1);refresh();}}>{catalogPageSizes.map(n=><option key={n} value={n}>{n}</option>)}</select></div>
                </div>
                <p className="small text-muted mt-2">{t("Jordan time (Asia/Amman)")}</p>
                {invalid&&<p className="text-danger" role="alert">{t(invalid)}</p>}
                <div className="d-flex gap-2 flex-wrap"><button type="submit" className="btn btn-success" disabled={Boolean(invalid)}>{t("Apply filters")}</button><button type="button" className="management-btn-secondary" onClick={reset}>{t("Reset")}</button><button type="button" className="management-btn-secondary" onClick={refresh} disabled={loading}>{t("Refresh")}</button></div>
            </form>
        </section>
        {ready&&<section className="dashboard-card mb-4">
            <h5>{t("Totals by currency, scope, status and direction")}</h5>
            <p className="text-muted small">{t("Totals cover all matching entries, not just the current page. Currencies and advertising credits are not combined.")}</p>
            <div className="table-responsive"><table className="table management-table"><thead><tr>{["Currency","Scope","Status","Direction","Records","Amount"].map(h=><th key={h}>{t(h)}</th>)}</tr></thead><tbody>
              {summary.map(row=><tr key={[row.currency,row.scope,row.status,row.direction].join("-")}><td>{row.currency}</td><td>{t(ledgerLabel(row.scope))}</td><td>{t(ledgerLabel(row.status))}</td><td>{t(ledgerLabel(row.direction))}</td><td>{row.total}</td><td>{formatMoney(row.amount,row.currency)}</td></tr>)}
              {!summary.length&&<tr><td colSpan={6}>{t("No matching totals.")}</td></tr>}
            </tbody></table></div>
        </section>}
        <section className="dashboard-card">
            <h5>{t("Financial Ledger")}</h5>
            {error&&<div role="alert" className="alert alert-danger">{t(error)}</div>}
            <div className="table-responsive"><table className="table management-table align-middle">
                <thead><tr>{heads.map(h=><th key={h}>{t(h)}</th>)}</tr></thead>
                <tbody>{ready&&records.map(row=><tr key={row.id}>
                    <td>#{row.id}</td><td>{businessName(row,language)}</td><td>{t(ledgerLabel(ledgerScope(row)))}</td><td>{t(ledgerLabel(row.transaction_type))}</td><td>{t(ledgerLabel(row.direction))}</td>
                    <td>{formatMoney(row.amount,row.currency)}</td><td>{t(ledgerLabel(row.status))}</td><td>{formatDate(row.created_at)}</td>
                    <td><button type="button" className="management-btn-secondary" aria-label={`${t("View details")} #${row.id}`} onClick={()=>setSelected(row)}><Eye size={16}/></button></td>
                </tr>)}
                {(!ready||!records.length)&&<tr><td colSpan={heads.length} className="text-center py-5">{t(loading?"Loading records...":error?"Unable to load records.":"No records found.")}</td></tr>}</tbody>
            </table></div>
            {ready&&<ManagementPagination pagination={result} language={language} loading={loading} onChange={next=>{setPage(next);refresh();}}/>}
        </section>
        {selected&&<LedgerDetail record={selected} language={language} onClose={()=>setSelected(null)}/>}
    </div>;
}
