import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Flag, ShieldCheck } from "lucide-react";
import { reportStatuses, reportStatus, reportPage, reportPath, reportStatusLabel, reportTypeLabel, reportReasonLabel, reportTarget } from "../../../utils/customerReportRules.mjs";
import { getCustomerReports } from "../../../services/customerReportService";
import "../../../styles/public/pages/customer-reports.css";

function dateFor(value, ar) {
    const date = new Date(value);
    return value && Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat(ar ? "ar-JO" : "en-JO", { dateStyle: "medium", timeZone: "Asia/Amman" }).format(date) : "—";
}
function ReportCard({ item, ar }) {
    const target = reportTarget(item, ar);
    return <article className="yt-report-card">
        <header><div className="yt-report-symbol"><Flag size={21} aria-hidden="true" /></div>
            <div className="yt-report-card-title"><small>{reportTypeLabel(item.reportable_type, ar)} · #{item.reportable_id}</small>
                <h2 dir="auto">{target?.path ? <Link to={target.path}>{target.name}</Link> : target?.name || reportTypeLabel(item.reportable_type, ar)}</h2></div>
            <span className={"yt-report-badge is-" + item.status}>{reportStatusLabel(item.status, ar)}</span></header>
        <p className="yt-report-reason" dir="auto">{reportReasonLabel(item.reason, ar)}</p>
        {item.description && <p className="yt-report-description" dir="auto">{item.description}</p>}
        <footer><span>{ar ? "رقم البلاغ" : "Report"} #{item.id}</span>
            <span>{ar ? "تاريخ الإرسال" : "Submitted"}: {dateFor(item.created_at, ar)}</span>
            {item.resolved_at && <span>{ar ? "تاريخ الإغلاق" : "Closed"}: {dateFor(item.resolved_at, ar)}</span>}</footer>
    </article>;
}
export default function CustomerReports({ ar }) {
    const [params] = useSearchParams();
    const status = reportStatus(params.get("status")), page = reportPage(params.get("page"));
    const [retry, setRetry] = useState(0);
    const key = status + ":" + page + ":" + retry;
    const [result, setResult] = useState(null);
    useEffect(() => {
        const controller = new AbortController();
        getCustomerReports(status, page, controller.signal).then(data => {
            if (!controller.signal.aborted) setResult({ key, data });
        }).catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
        return () => controller.abort();
    }, [status, page, key]);
    const state = result?.key === key ? result : null;
    const data = state?.data;
    return <div className="yt-customer-reports">
        <header className="yt-account-welcome"><div><h1>{ar ? "بلاغاتي" : "My reports"}</h1>
            <p>{ar ? "تابع البلاغات التي أرسلتها وحالة مراجعتها." : "Track the concerns you've submitted and their review status."}</p></div></header>
        <div className="yt-report-safety"><ShieldCheck size={22} aria-hidden="true" /><p>{ar ? "البلاغات ليست منشورات عامة. تظهر هنا حالة البلاغ فقط، دون ملاحظات الإشراف الداخلية." : "Reports are not public posts. You can see their status here, but not internal moderation notes."}</p></div>
        <nav className="yt-report-filters" aria-label={ar ? "تصفية البلاغات حسب الحالة" : "Filter reports by status"}>
            {["all", ...reportStatuses].map(value => <Link to={reportPath(value)} key={value} aria-current={status === value ? "page" : undefined} className={status === value ? "active" : ""}>{reportStatusLabel(value, ar)}</Link>)}
        </nav>
        {!state && <div className="yt-account-panel" role="status">{ar ? "جاري تحميل البلاغات…" : "Loading reports…"}</div>}
        {state?.error && <div className="yt-account-panel" role="alert"><p>{ar ? "تعذر تحميل البلاغات." : "Unable to load reports."}</p>
            <button className="yt-report-secondary" type="button" onClick={() => setRetry(n => n + 1)}>{ar ? "حاول مجدداً" : "Try again"}</button></div>}
        {data && <><p className="yt-report-total" role="status">{data.total} {ar ? "بلاغ" : "reports"}</p>
            {data.items.length ? <div className="yt-report-list">{data.items.map(item => <ReportCard key={item.id} ar={ar} item={item} />)}</div>
                : <div className="yt-report-empty"><span className="yt-report-symbol"><Flag size={25} aria-hidden="true"/></span>
                    <h2>{ar ? "لا توجد بلاغات هنا" : "No reports here"}</h2>
                    <p>{ar ? "يمكنك الإبلاغ عن مشكلة من صفحة التجربة أو الطلعة أو التقييم." : "You can report concerns directly from an experience, outing or review."}</p>
                    {status !== "all" || page > 1 ? <Link className="yt-report-secondary" to="/account/reports">{ar ? "عرض كل البلاغات" : "View all reports"}</Link>
                        : <Link className="yt-report-secondary" to="/explore">{ar ? "استكشف الطشات" : "Explore experiences"}</Link>}</div>}
            {(data.lastPage > 1 || page > 1) && <nav className="yt-report-pagination" aria-label={ar ? "صفحات البلاغات" : "Report pages"}>
                {page > 1 && <Link className="yt-report-secondary" to={reportPath(status, Math.min(page - 1, data.lastPage))}>{ar ? "السابق" : "Previous"}</Link>}
                <span>{ar ? "صفحة" : "Page"} {page} / {data.lastPage}</span>
                {page < Math.min(data.lastPage, 10000) && <Link className="yt-report-secondary" to={reportPath(status, page + 1)}>{ar ? "التالي" : "Next"}</Link>}
            </nav>}</>}
    </div>;
}
