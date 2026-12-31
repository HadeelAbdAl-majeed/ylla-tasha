import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bell, CalendarDays, Check, CheckCheck, Flag, Star, Users, Wallet, ArrowRight, UserRound } from "lucide-react";
import { getNotifications, markAllNotificationsRead, markNotificationRead, notificationRefreshEvent } from "../../../services/customerNotificationService";
import { notificationFilter, notificationPage, notificationPresentation } from "../../../utils/customerNotificationRules.mjs";
import "../../../styles/public/components/customer-notifications.css";

const icons = { booking: CalendarDays, payment: Wallet, host: Users, outing: Users, owner: UserRound, review: Star, report: Flag, other: Bell };
const dateText = (value, ar) => new Intl.DateTimeFormat(ar ? "ar-JO" : "en-JO", {
    timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short"
}).format(new Date(value));

export default function CustomerNotifications({ ar }) {
    const [params, setParams] = useSearchParams();
    const filter = notificationFilter(params.get("filter"));
    const page = notificationPage(params.get("page"));
    return <NotificationList key={filter + ":" + page} ar={ar} filter={filter} page={page} navigate={(f, p) => {
        setParams({ ...(f === "unread" ? { filter: f } : {}), ...(p > 1 ? { page: String(p) } : {}) });
    }} />;
}

function NotificationList({ ar, filter, page, navigate }) {
    const [state, setState] = useState({ data: null, error: false });
    const [retry, setRetry] = useState(0);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const mutation = useRef(null);
    useEffect(() => {
        const controller = new AbortController();
        getNotifications(filter, page, controller.signal).then(data => {
            if (!controller.signal.aborted) setState({ data, error: false });
        }).catch(() => {
            if (!controller.signal.aborted) setState({ data: null, error: true });
        });
        return () => controller.abort();
    }, [filter, page, retry]);
    useEffect(() => () => mutation.current?.abort(), []);
    function refresh() {
        setState({ data: null, error: false });
        setRetry(v => v + 1);
    }
    async function mark(id) {
        if (mutation.current) return;
        const controller = new AbortController();
        mutation.current = controller;
        setBusy(true);
        setMessage("");
        try {
            if (id) await markNotificationRead(id, controller.signal);
            else await markAllNotificationsRead(controller.signal);
            if (controller.signal.aborted) return;
            window.dispatchEvent(new Event(notificationRefreshEvent));
            setMessage(ar ? "تم تحديث الإشعارات." : "Notifications updated.");
            refresh();
        } catch {
            if (!controller.signal.aborted) setMessage(ar ? "تعذر تحديث الإشعارات. حاول مرة أخرى." : "Could not update notifications. Please try again.");
        } finally {
            if (!controller.signal.aborted) {
                mutation.current = null;
                setBusy(false);
            }
        }
    }
    const data = state.data;
    return <section className="yt-notifications">
        <header className="yt-account-welcome yt-notification-heading">
            <div><h1>{ar ? "الإشعارات" : "Notifications"}</h1>
                <p>{ar ? "تابع آخر تحديثات حجوزاتك وطلعاتك وحسابك." : "Stay up to date with your bookings, outings and account."}</p>
            </div>
            <button type="button" className="yt-account-button outline" disabled={!data || !data.unread_count || busy} onClick={() => mark(null)}>
                <CheckCheck size={18} aria-hidden="true" />{ar ? "تحديد الكل كمقروء" : "Mark all as read"}
            </button>
        </header>
        <div className="yt-notification-toolbar">
            <nav className="yt-account-filters" aria-label={ar ? "تصفية الإشعارات" : "Filter notifications"}>
                {["all", "unread"].map(f => <button type="button" key={f} className={f === filter ? "active" : ""} aria-pressed={f === filter} disabled={busy}
                    onClick={() => navigate(f, 1)}>{f === "all" ? ar ? "الكل" : "All" : ar ? "غير مقروءة" : "Unread"}</button>)}
            </nav>
            {data && <span className="yt-notification-total" role="status">{data.unread_count} {ar ? "غير مقروءة" : "unread"}</span>}
        </div>
        {message && <p className="yt-notification-message" role="status">{message}</p>}
        {!data ? <div className="yt-account-empty" role={state.error ? "alert" : "status"}>
            <p>{state.error ? ar ? "تعذر تحميل الإشعارات." : "Unable to load notifications." : ar ? "جاري تحميل الإشعارات…" : "Loading notifications…"}</p>
            {state.error && <button className="yt-account-button outline" type="button" onClick={refresh}>{ar ? "إعادة المحاولة" : "Retry"}</button>}
        </div> : data.items.length ? <div className="yt-notification-list" aria-busy={busy}>
            {data.items.map(item => {
                const info = notificationPresentation(item, ar);
                const Icon = icons[info.category] || Bell;
                return <article key={item.id} className={"yt-notification-row" + (item.read_at ? "" : " is-unread")}>
                    <span className="yt-account-icon"><Icon size={22} aria-hidden="true" /></span>
                    <div className="yt-notification-copy">
                        <div className="yt-notification-title"><h2>{info.title}</h2>{!item.read_at && <span>{ar ? "جديد" : "New"}</span>}</div>
                        <p>{info.description}</p>
                        <time dateTime={item.created_at}>{dateText(item.created_at, ar)}</time>
                    </div>
                    <div className="yt-notification-actions">
                        <Link to={info.to} className="yt-notification-link">{ar ? "عرض التفاصيل" : "View details"} <ArrowRight size={15} aria-hidden="true" /></Link>
                        {!item.read_at && <button type="button" className="yt-account-button outline compact" disabled={busy} onClick={() => mark(item.id)}>
                            <Check size={14} aria-hidden="true" />{ar ? "تحديد كمقروء" : "Mark as read"}
                        </button>}
                    </div>
                </article>;
            })}
        </div> : <div className="yt-account-empty"><span className="yt-account-icon"><Bell size={24} aria-hidden="true" /></span>
            <h2>{filter === "unread" ? ar ? "أنت متابع لكل جديد" : "You're all caught up" : ar ? "لا توجد إشعارات بعد" : "No notifications yet"}</h2>
            <p>{ar ? "تظهر هنا تحديثات حسابك الجديدة عند حدوثها." : "New account updates will appear here as they happen."}</p>
            {filter === "unread" && <button className="yt-account-button outline" type="button" onClick={() => navigate("all", 1)}>{ar ? "عرض الكل" : "View all"}</button>}
        </div>}
        {data && (page > 1 || data.last_page > 1) && <nav className="yt-account-pagination" aria-label={ar ? "صفحات الإشعارات" : "Notification pages"}>
            {page > 1 && <button type="button" className="yt-account-button outline compact" disabled={busy} onClick={() => navigate(filter, Math.min(page - 1, data.last_page))}>{ar ? "السابق" : "Previous"}</button>}
            <span>{ar ? "صفحة" : "Page"} {page} / {data.last_page}</span>
            {page < data.last_page && <button type="button" className="yt-account-button outline compact" disabled={busy} onClick={() => navigate(filter, page + 1)}>{ar ? "التالي" : "Next"}</button>}
        </nav>}
    </section>;
}
