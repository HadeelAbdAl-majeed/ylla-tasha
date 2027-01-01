import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Clock3, FileCheck, FileText, LockKeyhole, RefreshCw, ShieldCheck, TriangleAlert, Upload, X } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import api from "../../services/api";
import { validateVerificationDocument } from "../../utils/ownerVerificationRules";
import { ownerApplicationProgress, missingOwnerDocuments } from "../../utils/ownerApplicationProgress.mjs";
import "../../styles/public/pages/owner-application.css";

const endpoint = "/api/customer/owner-application";
const fields = ["identity_document", "business_registration_document"];

function Progress({ status, t }) {
    const states = ownerApplicationProgress(status);
    const steps = [
        [t("Apply", "تقديم الطلب"), t("Upload your documents", "ارفع المستندات المطلوبة")],
        [t("Review", "مراجعة الطلب"), t("Our team checks your application", "يراجع فريقنا طلبك")],
        [t("Get started", "ابدأ العمل"), t("Access your owner dashboard", "ادخل إلى لوحة صاحب العمل")],
    ];
    const labels = {
        current: t("In progress", "المرحلة الحالية"),
        complete: t("Completed", "مكتملة"),
        ready: t("Ready to start", "جاهز للبدء"),
        attention: t("Not approved", "لم تتم الموافقة"),
        upcoming: t("Upcoming", "المرحلة التالية"),
        paused: t("On hold", "موقوفة"),
        unknown: t("Not available", "غير متوفرة"),
    };
    return <ol className="yt-owner-steps" aria-label={t("Application progress", "مراحل الطلب")}>
        {steps.map(([title, description], index) => {
            const state = states[index];
            return <li key={index} className={"yt-owner-step is-" + state}
                aria-current={["current", "ready", "attention"].includes(state) ? "step" : undefined}>
                <div className="yt-owner-step-circle" aria-hidden="true">
                    {state === "complete" ? <Check size={18}/> : state === "attention" ? <X size={17}/> : state === "paused" ? <LockKeyhole size={15}/> : index + 1}
                </div>
                <div className="yt-owner-step-copy">
                    <strong>{title}</strong>
                    <small>{description}</small>
                    <span className="yt-owner-step-state">{labels[state]}</span>
                </div>
            </li>;
        })}
    </ol>;
}

function DocumentUpload({ name, title, description, file, error, busy, onChange, t }) {
    const selected = Boolean(file && !validateVerificationDocument(file));
    return <div className={"yt-owner-document" + (selected ? " is-selected" : "") + (error ? " is-invalid" : "")}>
        <div className="yt-owner-document-title">
            <span className="yt-owner-document-icon">{selected ? <FileCheck size={21}/> : <FileText size={21}/>}</span>
            <div><label htmlFor={"owner-" + name}>{title}</label><p>{description}</p></div>
        </div>
        <label className="yt-owner-upload" htmlFor={"owner-" + name}>
            <Upload size={18} aria-hidden="true"/>
            <span>{selected ? t("Replace file", "استبدال الملف") : t("Choose file", "اختيار ملف")}</span>
            <input id={"owner-" + name} name={name} type="file" accept=".pdf,.jpg,.jpeg,.png" required disabled={busy}
                aria-label={title} aria-invalid={Boolean(error)} aria-describedby={"owner-" + name + "-hint"}
                onChange={event => onChange(name, event.target.files?.[0] || null)}/>
        </label>
        <div className="yt-owner-file-info" id={"owner-" + name + "-hint"}>
            {file && <span className="yt-owner-file-name">{file.name}</span>}
            <small>PDF, JPG, JPEG, PNG · 5 MB</small>
        </div>
        {error && <p className="yt-owner-field-error" role="alert">{error}</p>}
    </div>;
}

export default function OwnerApplication({ ar }) {
    const { refreshProfile } = useAuth();
    const [record, setRecord] = useState(null);
    const [error, setError] = useState("");
    const [fileErrors, setFileErrors] = useState({});
    const [files, setFiles] = useState({});
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const lock = useRef(false);
    const t = (en, arabic) => ar ? arabic : en;

    useEffect(() => {
        const controller = new AbortController();
        api.get(endpoint, { signal: controller.signal }).then(({ data }) => {
            if (!controller.signal.aborted) setRecord(data);
        }).catch(() => {
            if (!controller.signal.aborted) setError("load");
        });
        return () => controller.abort();
    }, [revision]);

    const status = record?.owner_status;
    const canSubmit = ["not_applied", "rejected"].includes(status);
    const validFiles = fields.every(name => files[name] && !validateVerificationDocument(files[name]));
    const missing = status === "pending" ? missingOwnerDocuments(record.data?.documents) : [];
    const labels = {
        not_applied: t("Not applied", "لم تقدم طلباً"),
        pending: t("Pending review", "قيد المراجعة"),
        approved: t("Approved", "تمت الموافقة"),
        rejected: t("Rejected", "مرفوض"),
        suspended: t("Suspended", "موقوف"),
    };
    const titles = {
        not_applied: t("Complete your application", "أكمل طلب الانضمام"),
        rejected: t("Update and resubmit", "عدّل طلبك وأعد إرساله"),
        pending: t("Your application is under review", "طلبك قيد المراجعة"),
        approved: t("Welcome to Ylla Tasha!", "أهلاً بك في يلا طشة!"),
        suspended: t("Owner access is suspended", "تم إيقاف صلاحية المالك"),
    };
    const invalidFile = t("Choose a non-empty PDF, JPG, JPEG or PNG up to 5 MB.", "اختر ملف PDF أو JPG أو JPEG أو PNG غير فارغ حتى 5 ميجابايت.");

    function changeFile(name, file) {
        setFiles(previous => ({ ...previous, [name]: file }));
        setFileErrors(previous => ({ ...previous, [name]: file && validateVerificationDocument(file) ? invalidFile : "" }));
    }

    function refreshStatus() {
        if (lock.current || busy) return;
        setError(""); setFileErrors({}); setFiles({}); setRecord(null); setRevision(n => n + 1);
    }

    async function submit(event) {
        event.preventDefault();
        if (lock.current || !canSubmit) return;
        const form = new FormData(event.currentTarget);
        const errors = Object.fromEntries(fields.filter(name => validateVerificationDocument(form.get(name))).map(name => [name, invalidFile]));
        if (Object.keys(errors).length) { setFileErrors(errors); return; }
        lock.current = true; setBusy(true); setError(""); setFileErrors({});
        try {
            await api.get("/sanctum/csrf-cookie");
            const { data } = await api.post(endpoint, form);
            setRecord(data); setFiles({});
            // Do not treat a successful submission as a failed upload if session refresh fails.
            try { await refreshProfile(); } catch { /* Status is already confirmed by the API. */ }
        } catch (failure) {
            const errors = failure.response?.data?.errors;
            if (failure.response?.status === 422 && fields.some(name => errors?.[name])) {
                setFileErrors(Object.fromEntries(fields.filter(name => errors?.[name]).map(name => [name, invalidFile])));
            } else {
                setError("submit");
                setRecord(null); setFiles({}); setRevision(n => n + 1);
            }
        } finally { lock.current = false; setBusy(false); }
    }

    async function openDashboard() {
        if (lock.current) return;
        lock.current = true; setBusy(true); setError("");
        try {
            const user = await refreshProfile();
            if (user?.owner_status === "approved") window.location.assign("/owner/dashboard");
            else { setRecord(null); setRevision(n => n + 1); }
        } catch { setError("load"); }
        finally { lock.current = false; setBusy(false); }
    }

    return <section className="yt-owner-application">
        <header className="yt-account-welcome">
            <div>
                <h1>{t("Become a business owner", "انضم كصاحب عمل")}</h1>
                <p>{t("Reach customers, manage bookings and grow your business.", "وصل لعملاء جدد وأدر حجوزاتك وطور أعمالك.")}</p>
            </div>
        </header>

        <section className="yt-owner-progress-panel" aria-label={t("Application status", "حالة الطلب")}>
            <div className="yt-owner-panel-heading">
                <h2>{t("Application progress", "مراحل طلب الانضمام")}</h2>
                <div className="yt-owner-status-actions">
                    {status && <span className={"yt-owner-status is-" + status}>{labels[status] || t("Unknown status", "حالة غير معروفة")}</span>}
                    {(!canSubmit || error) && <button type="button" className="yt-owner-refresh" disabled={busy || (!record && !error)} onClick={refreshStatus}>
                        <RefreshCw size={16} aria-hidden="true"/>{t("Refresh status", "تحديث الحالة")}
                    </button>}
                </div>
            </div>
            <Progress status={status} t={t}/>
        </section>

        {error && <p role="alert" className="yt-owner-alert"><TriangleAlert size={19} aria-hidden="true"/>{t("Unable to complete the request. Refresh the status before trying again.", "تعذر إكمال الطلب. حدّث الحالة قبل المحاولة مجدداً.")}</p>}
        {!record && !error && <p role="status" className="yt-owner-loading">{t("Loading application...", "جاري تحميل الطلب...")}</p>}
        {record && <section className="yt-owner-form">
            <div className="yt-owner-panel-heading">
                <div><h2>{titles[status] || t("Application details", "تفاصيل الطلب")}</h2>
                    {canSubmit && <p>{t("Upload both required documents so our team can verify your business.", "ارفع المستندين المطلوبين ليتمكن فريقنا من توثيق منشأتك.")}</p>}
                </div>
                {canSubmit && <span className="yt-owner-required-count">{fields.filter(name => files[name] && !validateVerificationDocument(files[name])).length}/2 {t("documents selected", "مستندات مختارة")}</span>}
            </div>

            {status === "pending" && <>
                <div className="yt-owner-status-message">
                    <Clock3 size={27} aria-hidden="true"/>
                    <div><strong>{t("Awaiting a decision", "بانتظار القرار")}</strong><p>{t("Our team will review your submitted documents. Check this page for your application status.", "سيراجع فريقنا المستندات المرسلة. تابع هذه الصفحة لمعرفة حالة طلبك.")}</p></div>
                </div>
                {missing.length > 0 && <p role="status" className="yt-owner-alert"><TriangleAlert size={18} aria-hidden="true"/>{t("A required document is missing. Contact support or wait for the review decision to resubmit both documents.", "طلبك يفتقد مستنداً مطلوباً. تواصل مع الدعم أو انتظر قرار المراجعة لإعادة تقديم المستندين.")}</p>}
                {Array.isArray(record.data?.documents) && <ul className="yt-owner-received">
                    {[[ "identity", t("Identity document", "وثيقة الهوية")], ["business_registration", t("Business registration", "السجل التجاري")]].map(([type, label]) => <li key={type}>
                        {missing.includes(type) ? <TriangleAlert size={18}/> : <FileCheck size={18}/>}<span>{label}</span><small>{missing.includes(type) ? t("Missing", "ناقص") : t("Submitted", "تم الإرسال")}</small>
                    </li>)}
                </ul>}
            </>}
            {status === "approved" && <>
                <div className="yt-owner-status-message is-approved"><ShieldCheck size={30} aria-hidden="true"/><div><strong>{t("Your owner access is ready", "صلاحية صاحب العمل جاهزة")}</strong><p>{t("Open your dashboard to set up and manage your business.", "افتح لوحة التحكم لإعداد وإدارة منشأتك.")}</p></div></div>
                <button type="button" className="yt-account-button" disabled={busy} onClick={openDashboard}>{t("Open Owner Dashboard", "افتح لوحة صاحب العمل")} <ArrowRight size={17} aria-hidden="true"/></button>
            </>}
            {status === "suspended" && <p className="yt-owner-alert"><LockKeyhole size={18} aria-hidden="true"/>{t("Contact support about your owner access.", "تواصل مع الدعم بشأن صلاحية صاحب العمل.")}</p>}
            {status === "rejected" && <div className="yt-owner-alert"><TriangleAlert size={20} aria-hidden="true"/><div><strong>{t("Review decision", "قرار المراجعة")}</strong><p>{record.data?.rejection_reason || t("You may submit a new application.", "يمكنك تقديم طلب جديد.")}</p></div></div>}

            {canSubmit && <form onSubmit={submit}>
                <div className="yt-owner-documents">
                    <DocumentUpload name="identity_document" title={t("Identity document (required)", "وثيقة الهوية (مطلوبة)")}
                        description={t("Your valid personal identification.", "وثيقة إثبات هويتك الشخصية السارية.")} file={files.identity_document} error={fileErrors.identity_document} busy={busy} onChange={changeFile} t={t}/>
                    <DocumentUpload name="business_registration_document" title={t("Business registration (required)", "السجل التجاري للمنشأة (مطلوب)")}
                        description={t("Official commercial registration for your business.", "وثيقة التسجيل التجاري الرسمية لمنشأتك.")} file={files.business_registration_document} error={fileErrors.business_registration_document} busy={busy} onChange={changeFile} t={t}/>
                </div>
                <label className="yt-owner-notes">{t("Tell us about your business (optional)", "حدثنا عن عملك (اختياري)")}
                    <textarea name="notes" rows={4} maxLength={5000} disabled={busy} placeholder={t("What does your business offer?", "ماذا تقدم منشأتك؟")}/>
                </label>
                <div className="yt-owner-submit-footer">
                    <p><LockKeyhole size={17} aria-hidden="true"/>{t("Documents are stored privately for verification.", "تُحفظ المستندات بشكل خاص للتحقق.")}</p>
                    <button className="yt-account-button" type="submit" disabled={busy || !validFiles}>{busy ? t("Submitting...", "جاري الإرسال...") : t("Submit application", "إرسال الطلب")}<ArrowRight size={18} aria-hidden="true"/></button>
                </div>
            </form>}
        </section>}
        <Link className="yt-owner-back" to="/account">{t("Back to my account", "العودة لحسابي")}</Link>
    </section>;
}
