import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import "../../styles/public/typography.css";
import "../../styles/public/pages/customer-auth.css";

export default function PasswordRecoveryPage({ reset = false }) {
    const [ar, setAr] = useState(() => localStorage.getItem("yt-language") === "ar");
    const [params] = useState(() => new URLSearchParams(window.location.hash.slice(1)));
    const [email, setEmail] = useState(params.get("email") || "");
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState(false);
    const lock = useRef(false);
    const token = params.get("token");
    useEffect(() => { if (reset && window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname); }, [reset]);
    const t = (en, arabic) => ar ? arabic : en;
    async function submit(event) {
        event.preventDefault();
        if (lock.current) return;
        lock.current = true; setBusy(true); setError(false);
        try {
            await api.get("/sanctum/csrf-cookie");
            await api.post(`/api/customer/${reset ? "reset-password" : "forgot-password"}`, reset ? { email, token, password, password_confirmation: confirmation } : { email });
            setDone(true); setPassword(""); setConfirmation("");
        } catch { setError(true); }
        finally { lock.current = false; setBusy(false); }
    }
    return <main className="yt-customer-auth" dir={ar ? "rtl" : "ltr"} lang={ar ? "ar" : "en"}>
        <header className="yt-auth-header"><Link to="/"><img className="yt-auth-logo" src="/images/brand/logo-horizontal.png" alt="Ylla Tasha" /></Link><button className="yt-auth-language" onClick={() => { localStorage.setItem("yt-language", ar ? "en" : "ar"); setAr(!ar); }}>{ar ? "English" : "العربية"}</button></header>
        <div className="yt-auth-main"><section className="yt-auth-story"><h1>{t("Your next Tasha starts here.", "طشتك الجاية بتبلش هون.")}</h1></section><section className="yt-auth-card" aria-labelledby="recovery-title">
        <h2 id="recovery-title">{reset ? t("Reset password", "إعادة تعيين كلمة المرور") : t("Forgot password?", "نسيت كلمة المرور؟")}</h2>
        {done ? <p className="yt-auth-success" role="status">{reset ? t("Password changed. Sign in again.", "تم تغيير كلمة المرور. سجل الدخول مجددا.") : t("If your account is eligible, check your email for a reset link.", "إذا كان حسابك مؤهلا، تحقق من بريدك الإلكتروني لاستلام الرابط.")}</p> : reset && !token ? <p role="alert">{t("Request a new reset link.", "اطلب رابط استعادة جديد.")}</p> : <form onSubmit={submit}>
        <label>{t("Email address", "البريد الإلكتروني")}<input style={{display:"block",width:"100%",padding:12,marginBlock:8}} type="email" autoComplete="email" required maxLength={255} value={email} onChange={e => setEmail(e.target.value)} disabled={busy} /></label>
        {reset && <><label>{t("New password", "كلمة المرور الجديدة")}<input style={{display:"block",width:"100%",padding:12,marginBlock:8}} type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} disabled={busy}/></label><label>{t("Confirm password", "تأكيد كلمة المرور")}<input style={{display:"block",width:"100%",padding:12,marginBlock:8}} type="password" autoComplete="new-password" required value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={busy}/></label></>}
        {error && <p className="yt-auth-error" role="alert">{t("Unable to complete request. Check your details or request a new link.", "تعذر إكمال الطلب. تحقق من البيانات أو اطلب رابطا جديدا.")}</p>}
        <button className="yt-auth-submit" disabled={busy || (reset && password !== confirmation)}>{busy ? t("Please wait…", "يرجى الانتظار") : reset ? t("Reset password", "تغيير كلمة المرور") : t("Send reset link", "إرسال رابط الاستعادة")}</button></form>}
        <p className="yt-auth-switch"><Link to="/login">{t("Back to sign in", "العودة لتسجيل الدخول")}</Link></p>{reset && <p className="yt-auth-switch"><Link to="/forgot-password">{t("Request a new link", "طلب رابط جديد")}</Link></p>}
        </section></div><footer className="yt-auth-footer">© 2026 Ylla Tasha</footer></main>;
}
