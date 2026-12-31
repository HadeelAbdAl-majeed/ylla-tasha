import { useEffect, useRef, useState } from "react";
import { startGoogleAuth, getGooglePending, completeGoogleAuth, cancelGoogleAuth } from "../../../services/googleAuthService";
import { customerAuthPath } from "../../../utils/customerAuthRules.mjs";

function GoogleLogo() {
    return <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"/>
        <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.5l-6.6-5.1c-1.8 1.2-4.2 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20.4 20.4 0 0 0 24 44z"/>
        <path fill="#FBBC05" d="M12.6 27.9a12.2 12.2 0 0 1 0-7.8v-5.3H5.8a20 20 0 0 0 0 18.4l6.8-5.3z"/>
        <path fill="#EA4335" d="M24 11.7c3 0 5.6 1 7.7 3l5.8-5.8C34.1 5.8 29.5 4 24 4A20.4 20.4 0 0 0 5.8 14.8l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4z"/>
    </svg>;
}

const messages = {
    en: {
        or: "or", google: "Continue with Google", pending: "Connecting to Google…",
        error: "Google sign-in could not be completed. Please try again.",
        cancelled: "Google sign-in was cancelled.", blocked: "This account cannot use customer Google sign-in.",
        unverified: "Use a verified Gmail or Google Workspace account.",
        unavailable: "Google sign-in is not configured yet.", expired: "Your Google session expired. Start again.",
        link: "Link your existing account", linkDescription: "Enter your existing Ylla Tasha password once to securely link Google.",
        register: "Complete your profile", registerDescription: "Confirm your name and enter your phone number to finish creating your account.",
        first_name: "First name", last_name: "Last name", phone: "Phone number", password: "Existing password",
        submit: "Continue", cancel: "Cancel", wrong: "Check your password or profile details.", busy: "Please wait…",
    },
    ar: {
        or: "أو", google: "المتابعة باستخدام Google", pending: "جاري الاتصال بـ Google…",
        error: "تعذر تسجيل الدخول باستخدام Google. حاول مرة أخرى.",
        cancelled: "تم إلغاء تسجيل الدخول باستخدام Google.", blocked: "لا يمكن استخدام هذا الحساب للدخول عبر Google كعميل.",
        unverified: "استخدم حساب Gmail أو Google Workspace موثقاً.",
        unavailable: "لم يتم إعداد تسجيل الدخول باستخدام Google بعد.", expired: "انتهت صلاحية جلسة Google. ابدأ مرة أخرى.",
        link: "ربط حسابك الحالي", linkDescription: "أدخل كلمة مرور يلّا طشة الحالية مرة واحدة لربط Google بأمان.",
        register: "أكمل ملفك الشخصي", registerDescription: "أكد اسمك وأدخل رقم الهاتف لإتمام إنشاء الحساب.",
        first_name: "الاسم الأول", last_name: "اسم العائلة", phone: "رقم الهاتف", password: "كلمة المرور الحالية",
        submit: "متابعة", cancel: "إلغاء", wrong: "تحقق من كلمة المرور أو بيانات الملف الشخصي.", busy: "يرجى الانتظار…",
    },
};

export function GoogleAuthButton({ language, destination, explore, disabled, result, onBusyChange }) {
    const t = messages[language];
    const [busy, setBusy] = useState(false);
    const locked = useRef(false);
    const [error, setError] = useState("");
    const resultMessage = ["error", "cancelled", "blocked", "unverified"].includes(result) ? t[result] : "";
    async function begin() {
        if (locked.current || disabled) return;
        locked.current = true;
        setBusy(true); onBusyChange?.(true); setError("");
        try {
            await startGoogleAuth({ returnTo: destination, explore, language });
        } catch (e) {
            setError(e?.response?.status === 503 ? "unavailable" : "error");
            locked.current = false; setBusy(false); onBusyChange?.(false);
        }
    }
    return <div className="yt-google-auth">
        <div className="yt-google-divider"><span>{t.or}</span></div>
        {(error || resultMessage) && <p className="yt-auth-error" role="alert">{error ? t[error] : resultMessage}</p>}
        <button type="button" className="yt-google-button" onClick={begin} disabled={disabled || busy}>
            <GoogleLogo />{busy ? t.pending : t.google}
        </button>
    </div>;
}

export function GoogleAuthCompletion({ language, destination, explore }) {
    const t = messages[language];
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ first_name: "", last_name: "", phone: "", password: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const locked = useRef(false);
    const back = customerAuthPath("login", destination, explore);
    useEffect(() => {
        const controller = new AbortController();
        getGooglePending(controller.signal).then(p => {
            if (controller.signal.aborted) return;
            if (!["link", "register"].includes(p.mode)) throw new Error("Invalid pending profile");
            setProfile(p);
            setForm(f => ({ ...f, first_name: p.first_name || "", last_name: p.last_name || "" }));
        }).catch(e => { if (!controller.signal.aborted) setError(e?.response?.status === 410 ? "expired" : "error"); });
        return () => controller.abort();
    }, []);
    async function complete(e) {
        e.preventDefault();
        if (locked.current || !profile) return;
        locked.current = true; setBusy(true); setError("");
        try {
            const fields = profile.mode === "link" ? { password: form.password }
                : { first_name: form.first_name.trim(), last_name: form.last_name.trim(), phone: form.phone.trim() };
            await completeGoogleAuth(fields);
            window.location.replace(back); // Restore the new Laravel session with the existing AuthProvider.
        } catch (e) {
            setError(e?.response?.status === 422 ? "wrong" : e?.response?.status === 410 ? "expired" : "error");
            locked.current = false; setBusy(false);
        }
    }
    async function cancel() {
        if (locked.current) return;
        locked.current = true; setBusy(true);
        try { await cancelGoogleAuth(); }
        catch { /* The pending server session still expires automatically. */ }
        window.location.replace(back);
    }
    function field(name, type, autoComplete, maxLength) {
        return <div className="yt-auth-field" key={name}>
            <label htmlFor={"google-" + name}>{t[name]}</label>
            <input id={"google-" + name} type={type} autoComplete={autoComplete} maxLength={maxLength}
                value={form[name]} required disabled={busy} onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))} />
        </div>;
    }
    return <>
        <h2 id="customer-auth-title">{profile ? t[profile.mode] : t.pending}</h2>
        {profile && <>
            <p className="yt-auth-subtitle">{t[profile.mode + "Description"]}</p>
            <p className="yt-google-email" dir="ltr"><GoogleLogo />{profile.email}</p>
            <form onSubmit={complete} aria-busy={busy}>
                {profile.mode === "link" ? field("password", "password", "current-password", 72) : <>
                    <div className="yt-auth-names">{field("first_name", "text", "given-name", 100)}{field("last_name", "text", "family-name", 100)}</div>
                    {field("phone", "tel", "tel", 20)}
                </>}
                {error && <p className="yt-auth-error" role="alert">{t[error]}</p>}
                <button className="yt-auth-submit" type="submit" disabled={busy}>{busy ? t.busy : t.submit}</button>
            </form>
        </>}
        {!profile && error && <p className="yt-auth-error" role="alert">{t[error]}</p>}
        <button type="button" className="yt-google-cancel" disabled={busy} onClick={cancel}>{t.cancel}</button>
    </>;
}
