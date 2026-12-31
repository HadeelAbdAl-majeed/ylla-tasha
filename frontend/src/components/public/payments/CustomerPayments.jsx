import { useEffect, useId, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Wallet, ShieldCheck, CalendarDays } from "lucide-react";
import { paymentStatuses, paymentStatus, paymentPage, paymentId, paymentPath, paymentAmount, paymentStatusLabel, paymentMethodLabel } from "../../../utils/customerPaymentRules.mjs";
import { getCustomerPayments } from "../../../services/customerPaymentService";
import "../../../styles/public/pages/customer-payments.css";

function dateFor(value, ar) {
    const date = new Date(value);
    return value && Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat(ar ? "ar-JO" : "en-JO", { timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short" }).format(date)
        : "—";
}
function Status({ value, ar }) {
    return <span className={"yt-payment-status is-" + value}>{paymentStatusLabel(value, ar)}</span>;
}
function PaymentCard({ item, ar }) {
    const bookingPath = "/account/bookings/" + paymentId(item.booking_id);
    return <article className="yt-payment-card">
        <header className="yt-payment-card-head"><div className="yt-payment-symbol"><Wallet size={21} aria-hidden="true" /></div>
            <div className="yt-payment-card-title"><small>{ar ? "رقم الدفع" : "Payment"} #{item.id}</small>
                <h2><Link to={bookingPath}>{ar ? "حجز" : "Booking"} <bdi>{item.booking?.booking_number || "#" + item.booking_id}</bdi></Link></h2>
                {item.is_sandbox && <span className="yt-payment-sandbox">{ar ? "عملية تجريبية" : "Sandbox transaction"}</span>}</div>
            <div className="yt-payment-amount"><small>{ar ? "مبلغ العملية" : "Payment amount"}</small><b>{paymentAmount(item.amount,item.currency,ar)}</b><Status value={item.status} ar={ar} /></div>
        </header>
        <dl className="yt-payment-facts">
            <div><dt>{ar ? "طريقة الدفع" : "Method"}</dt><dd>{paymentMethodLabel(item.payment_method,ar)}</dd></div>
            <div><dt>{ar ? "تاريخ تسجيل العملية" : "Recorded"}</dt><dd>{dateFor(item.created_at,ar)}</dd></div>
            {item.paid_at && <div><dt>{ar ? "تاريخ الدفع" : "Paid at"}</dt><dd>{dateFor(item.paid_at,ar)}</dd></div>}
        </dl>
        {item.refunds.length > 0 && <section className="yt-payment-refunds">
            <h3>{ar ? "الاستردادات المسجلة" : "Recorded refunds"}</h3>
            {item.refunds.map(refund => <div className="yt-payment-refund" key={refund.id}>
                <div><b>{paymentAmount(refund.amount,item.currency,ar)}</b><small>{ar ? "استرداد" : "Refund"} #{refund.id} · {dateFor(refund.refunded_at || refund.created_at,ar)}</small></div>
                <Status value={refund.status} ar={ar} />
            </div>)}
        </section>}
        <footer className="yt-payment-foot"><Link className="yt-account-button outline compact" to={bookingPath}><CalendarDays size={16} aria-hidden="true" />{ar ? "عرض الحجز" : "View booking"}</Link></footer>
    </article>;
}
export default function CustomerPayments({ ar }) {
    const [params, setParams] = useSearchParams();
    const status = paymentStatus(params.get("status")), page = paymentPage(params.get("page")), bookingId = paymentId(params.get("booking_id"));
    const filterId = useId();
    const [retry,setRetry] = useState(0), [result,setResult] = useState(null);
    const key = [status,page,bookingId,retry].join(":");
    useEffect(() => {
        const controller = new AbortController();
        getCustomerPayments(status,page,bookingId,controller.signal).then(data => {
            if (!controller.signal.aborted) setResult({ key,data });
        }).catch(() => { if (!controller.signal.aborted) setResult({ key,error:true }); });
        return () => controller.abort();
    },[status,page,bookingId,key]);
    const state = result?.key === key ? result : null;
    const data = state?.data;
    function changeStatus(value) {
        setParams(new URLSearchParams(paymentPath(value,1,bookingId).split("?")[1] || ""));
    }
    return <div className="yt-customer-payments">
        <header className="yt-account-welcome"><div><h1>{ar ? "مدفوعاتي" : "My payments"}</h1><p>{ar ? "تابع مدفوعات حجوزاتك والاستردادات المسجلة." : "Track booking payments and recorded refunds."}</p></div>
            <Link className="yt-account-button outline" to="/account/bookings">{ar ? "حجوزاتي" : "My bookings"}</Link></header>
        <div className="yt-payment-info"><ShieldCheck size={22} aria-hidden="true" /><div>
            <b>{ar ? "سجل المدفوعات" : "Payment history"}</b>
            <p>{ar ? "العمليات الموسومة بالتجريبية لا تنقل أموالاً حقيقية. تظهر الاستردادات المسجلة فقط، ولا يتم تنفيذ أي دفع أو استرداد من هذه الصفحة." : "Transactions marked Sandbox do not move real funds. This page shows recorded payments and refunds; it cannot charge or refund money."}</p>
        </div></div>
        <div className="yt-payment-controls">
            <div><label htmlFor={filterId}>{ar ? "حالة الدفع" : "Payment status"}</label>
                <select id={filterId} value={status} onChange={e=>changeStatus(e.target.value)}>
                    {["all",...paymentStatuses].map(value => <option key={value} value={value}>{paymentStatusLabel(value,ar)}</option>)}
                </select></div>
            {bookingId && <div className="yt-payment-filter-chip"><span>{ar ? "الحجز" : "Booking"} #{bookingId}</span>
                <Link to={paymentPath(status)}>{ar ? "عرض الكل" : "Clear booking filter"}</Link></div>}
        </div>
        {!state && <div className="yt-account-panel" role="status">{ar ? "جاري تحميل المدفوعات…" : "Loading payments…"}</div>}
        {state?.error && <div className="yt-account-panel" role="alert"><p>{ar ? "تعذر تحميل سجل المدفوعات." : "Unable to load payment history."}</p>
            <button className="yt-account-button outline" onClick={()=>setRetry(n=>n+1)}>{ar ? "حاول مجدداً" : "Try again"}</button></div>}
        {data && <>
            <p className="yt-payment-total" role="status">{data.total} {ar ? "عملية" : "payments"}</p>
            {data.items.length ? <div className="yt-payment-list">{data.items.map(item=><PaymentCard key={item.id} item={item} ar={ar}/>)}</div>
                : <div className="yt-payment-empty"><span className="yt-payment-symbol"><Wallet size={25} aria-hidden="true"/></span>
                    <h2>{ar ? "لا توجد مدفوعات هنا" : "No payments here"}</h2>
                    <p>{ar ? "ستظهر عمليات الدفع المسجلة لحجوزاتك هنا." : "Recorded payments for your bookings will appear here."}</p>
                    {status !== "all" || bookingId || page > 1 ? <Link className="yt-account-button outline" to="/account/payments">{ar ? "عرض جميع المدفوعات" : "View all payments"}</Link>
                        : <Link className="yt-account-button outline" to="/account/bookings">{ar ? "عرض حجوزاتي" : "View my bookings"}</Link>}</div>}
            {(data.lastPage > 1 || page > 1) && <nav className="yt-payment-pagination" aria-label={ar ? "صفحات المدفوعات" : "Payment pages"}>
                {page > 1 && <Link className="yt-account-button outline" to={paymentPath(status,Math.min(page-1,data.lastPage),bookingId)}>{ar ? "السابق" : "Previous"}</Link>}
                <span>{ar ? "صفحة" : "Page"} {page} / {data.lastPage}</span>
                {page < Math.min(10000,data.lastPage) && <Link className="yt-account-button outline" to={paymentPath(status,page+1,bookingId)}>{ar ? "التالي" : "Next"}</Link>}
            </nav>}
        </>}
    </div>;
}
