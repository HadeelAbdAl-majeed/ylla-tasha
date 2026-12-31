import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import api from "../../services/api";
import "../../styles/public/pages/owner-application.css";

const endpoint = "/api/customer/owner-application";
export default function OwnerApplication({ ar }) {
    const { refreshProfile } = useAuth();
    const [record, setRecord] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const lock = useRef(false);
    const t = (en, arabic) => ar ? arabic : en;
    useEffect(() => {
        const controller = new AbortController();
        api.get(endpoint, { signal: controller.signal }).then(({ data }) => {
            if (!controller.signal.aborted) setRecord(data);
        }).catch(() => { if (!controller.signal.aborted) setError("load"); });
        return () => controller.abort();
    }, [revision]);
    async function submit(event) {
        event.preventDefault();
        if (lock.current || !["not_applied", "rejected"].includes(record?.owner_status)) return;
        const form = new FormData(event.currentTarget);
        const file = form.get("identity_document");
        if (!file?.size || file.size > 5 * 1024 * 1024 || !/\.(pdf|jpe?g|png)$/i.test(file.name)) { setError("file"); return; }
        lock.current = true; setBusy(true); setError("");
        try {
            await api.get("/sanctum/csrf-cookie");
            const { data } = await api.post(endpoint, form);
            setRecord(data);
            await refreshProfile();
        } catch { setError("submit"); setRecord(null); setRevision(n => n + 1); }
        finally { lock.current = false; setBusy(false); }
    }
    const status = record?.owner_status;
    const labels = { not_applied: t("Not applied", "لم تقدم طلباً"), pending: t("Pending review", "قيد المراجعة"), approved: t("Approved", "تمت الموافقة"), rejected: t("Rejected", "مرفوض"), suspended: t("Suspended", "موقوف") };
    return <section className="yt-owner-application">
        <header><small>{t("GROW WITH YLLA TASHA", "كبر أعمالك مع يلا طشة")}</small><h1>{t("Become a business owner", "انضم كصاحب عمل")}</h1><p>{t("Reach customers, manage bookings and grow your business.", "وصل لعملاء جدد وأدر حجوزاتك وطور أعمالك.")}</p></header>
        <ol className="yt-owner-steps"><li>{t("Apply", "قدم الطلب")}</li><li>{t("Review", "المراجعة")}</li><li>{t("Get started", "ابدأ العمل")}</li></ol>
        {error && <p role="alert">{error === "file" ? t("Choose a PDF, JPG or PNG up to 5 MB.", "اختر ملف PDF أو JPG أو PNG حتى 5 ميجابايت.") : t("Unable to complete the request. Refresh the status before trying again.", "تعذر إكمال الطلب. حدث الحالة قبل المحاولة مجدداً.")}</p>}
        <button type="button" disabled={busy} onClick={() => { setError(""); setRecord(null); setRevision(n => n + 1); }}>{t("Refresh status", "تحديث الحالة")}</button>
        {!record && !error && <p role="status">{t("Loading application...", "جاري تحميل الطلب...")}</p>}
        {record && <div className="yt-owner-form"><h2>{labels[status] || t("Unknown status", "حالة غير معروفة")}</h2>
            {status === "pending" && <p>{t("Your application is awaiting review.", "طلبك بانتظار مراجعة الإدارة.")}</p>}
            {status === "approved" && <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { const user = await refreshProfile(); if (user?.owner_status === "approved") window.location.assign("/owner/dashboard"); else { setRecord(null); setRevision(n => n + 1); } } catch { setError("load"); } finally { setBusy(false); } }}>{t("Open Owner Dashboard", "افتح لوحة صاحب العمل")}</button>}
            {status === "suspended" && <p>{t("Contact support about your owner access.", "تواصل مع الدعم بشأن صلاحية صاحب العمل.")}</p>}
            {status === "rejected" && <p>{record.data?.rejection_reason || t("You may submit a new application.", "يمكنك تقديم طلب جديد.")}</p>}
            {["not_applied", "rejected"].includes(status) && <form onSubmit={submit}>
                <label>{t("Identity document (required)", "وثيقة الهوية (مطلوبة)")}<input type="file" name="identity_document" accept=".pdf,.jpg,.jpeg,.png" required disabled={busy} /></label><small>PDF, JPG, JPEG, PNG · 5 MB</small>
                <label>{t("Tell us about your business (optional)", "حدثنا عن عملك (اختياري)")}<textarea name="notes" rows={5} maxLength={5000} disabled={busy} /></label>
                <p>{t("Your document is stored privately for verification.", "يتم حفظ وثيقتك بشكل خاص للتحقق.")}</p>
                <button type="submit" disabled={busy}>{busy ? t("Submitting...", "جاري الإرسال...") : t("Submit application", "إرسال الطلب")}</button>
            </form>}
        </div>}
        <Link to="/account">{t("Back to my account", "العودة لحسابي")}</Link>
    </section>;
}
