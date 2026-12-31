import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, MapPin, LogOut } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { canAccessPortal, getUserPortal } from "../../utils/authRules";
import { registerCustomer } from "../../services/authService";
import { GoogleAuthButton, GoogleAuthCompletion } from "../../components/public/auth/GoogleAuth";
import { customerAuthPath, customerPayload, customerRequestError, safeCustomerReturn, safeExploreContext, validateCustomer } from "../../utils/customerAuthRules.mjs";
import "../../styles/public/typography.css";
import "../../styles/public/pages/customer-auth.css";

const words = {
    en: {
        tagline: "Your next Tasha starts here.", place: "Ad Deir, Petra", loginTitle: "Welcome back", registerTitle: "Create your account",
        loginSub: "Sign in to continue your journey.", registerSub: "Create an account to continue exploring.",
        first_name: "First name", last_name: "Last name", email: "Email address", phone: "Phone number",
        password: "Password", password_confirmation: "Confirm password", passwordPlaceholder: "Enter your password",
        confirmPlaceholder: "Repeat your password", passwordHint: "At least 8 characters.", remember: "Remember me",
        signIn: "Sign in", create: "Create account", newUser: "New to Ylla Tasha?", registerLink: "Create an account",
        existing: "Already have an account?", back: "Back to Explore", backExperience: "Back to experience",
        loading: "Checking session…", working: "Please wait…", show: "Show password", hide: "Hide password",
        signOut: "Sign out", sessionTitle: "You're signed in to another portal",
        sessionText: "Sign out before using a different customer account.",
        dashboard: "Open dashboard", created: "Account created. Sign in to continue.", failedSession: "Unable to verify your session. Retry before signing in.",
        retry: "Retry"
    },
    ar: {
        tagline: "طشتك الجاية بتبلّش هون.", place: "الدير، البتراء", loginTitle: "أهلاً بعودتك", registerTitle: "أنشئ حسابك",
        loginSub: "سجّل الدخول لمتابعة طشتك.", registerSub: "أنشئ حساباً وابدأ استكشاف التجارب.",
        first_name: "الاسم الأول", last_name: "اسم العائلة", email: "البريد الإلكتروني", phone: "رقم الهاتف",
        password: "كلمة المرور", password_confirmation: "تأكيد كلمة المرور", passwordPlaceholder: "أدخل كلمة المرور",
        confirmPlaceholder: "أعد إدخال كلمة المرور", passwordHint: "8 أحرف على الأقل.", remember: "تذكّرني",
        signIn: "تسجيل الدخول", create: "إنشاء حساب", newUser: "جديد في يلّا طشة؟", registerLink: "أنشئ حساباً",
        existing: "لديك حساب بالفعل؟", back: "العودة إلى الاستكشاف", backExperience: "العودة إلى التجربة",
        loading: "جاري التحقق من الجلسة…", working: "يرجى الانتظار…", show: "إظهار كلمة المرور", hide: "إخفاء كلمة المرور",
        signOut: "تسجيل الخروج", sessionTitle: "أنت مسجّل في بوابة أخرى",
        sessionText: "سجّل الخروج قبل استخدام حساب عميل مختلف.",
        dashboard: "فتح لوحة التحكم", created: "تم إنشاء الحساب. سجّل الدخول للمتابعة.", failedSession: "تعذر التحقق من الجلسة. أعد المحاولة قبل تسجيل الدخول.",
        retry: "إعادة المحاولة"
    }
};

function AuthField({ name, value, onChange, t, error, type = "text", placeholder, autoComplete, maxLength, disabled }) {
    const [show, setShow] = useState(false);
    const password = type === "password";
    const description = error ? `customer-${name}-error` : name === "password" && autoComplete === "new-password" ? "customer-password-hint" : undefined;
    return <div className="yt-auth-field">
        <label htmlFor={`customer-${name}`}>{t[name]}</label>
        <div className="yt-auth-input-wrap">
            <input id={`customer-${name}`} name={name} value={value} onChange={onChange}
                type={password && show ? "text" : type} placeholder={placeholder} autoComplete={autoComplete}
                disabled={disabled} maxLength={maxLength} required aria-invalid={Boolean(error)} aria-describedby={description}
                className={password ? "yt-auth-password" : undefined} dir={["email", "phone", "password", "password_confirmation"].includes(name) ? "ltr" : undefined} />
            {password && <button type="button" className="yt-auth-eye" onClick={() => setShow(v => !v)}
                aria-label={show ? t.hide : t.show} aria-pressed={show} disabled={disabled}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button>}
        </div>
        {name === "password" && autoComplete === "new-password" && <p id="customer-password-hint" className="yt-auth-hint">{t.passwordHint}</p>}
        {error && <p id={`customer-${name}-error`} className="yt-auth-field-error" role="alert">{error}</p>}
    </div>;
}

function CustomerAuthForm({ registering, language, t, destination, explore, initialEmail, accountCreated, googleResult }) {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        first_name: "", last_name: "", email: typeof initialEmail === "string" ? initialEmail.slice(0, 255) : "", phone: "",
        password: "", password_confirmation: "", remember: false
    });
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [googleBusy, setGoogleBusy] = useState(false);
    const locked = useRef(false);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    function change(event) {
        const { name, value, checked, type } = event.target;
        setForm(previous => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
        setErrors(previous => ({ ...previous, [name]: undefined }));
        setMessage("");
    }

    async function submit(event) {
        event.preventDefault();
        if (locked.current || googleBusy) return;
        const nextErrors = validateCustomer(form, registering, language);
        setErrors(nextErrors);
        setMessage("");
        if (Object.keys(nextErrors).length) {
            document.getElementById(`customer-${Object.keys(nextErrors)[0]}`)?.focus();
            return;
        }
        locked.current = true;
        setSubmitting(true);
        let created = false;
        try {
            if (registering) {
                await registerCustomer(customerPayload(form, true, language));
                created = true;
            }
            await login(customerPayload(form, false, language), "customer");
            // The authenticated user triggers the route guard's redirect.
        } catch (error) {
            if (!mounted.current) return;
            if (created) {
                navigate(customerAuthPath("login", destination, explore), {
                    replace: true, state: { accountCreated: true, email: form.email.trim() }
                });
            } else {
                setMessage(customerRequestError(error, registering, language));
            }
        } finally {
            locked.current = false;
            if (mounted.current) setSubmitting(false);
        }
    }

    function field(name, other = {}) {
        return <AuthField name={name} value={form[name]} onChange={change} t={t} error={errors[name]} disabled={submitting || googleBusy} {...other} />;
    }

    const Arrow = language === "ar" ? ArrowLeft : ArrowRight;
    return <>
        <h2 id="customer-auth-title">{registering ? t.registerTitle : t.loginTitle}</h2>
        <p className="yt-auth-subtitle">{registering ? t.registerSub : t.loginSub}</p>
        {accountCreated && <p className="yt-auth-success" role="status">{t.created}</p>}
        <form onSubmit={submit} noValidate aria-busy={submitting}>
            {registering && <div className="yt-auth-names">
                {field("first_name", { placeholder: t.first_name, autoComplete: "given-name", maxLength: 100 })}
                {field("last_name", { placeholder: t.last_name, autoComplete: "family-name", maxLength: 100 })}
            </div>}
            {field("email", { type: "email", placeholder: "you@example.com", autoComplete: "email", maxLength: 255 })}
            {registering && field("phone", { type: "tel", placeholder: "+962 7X XXX XXXX", autoComplete: "tel", maxLength: 20 })}
            {field("password", { type: "password", placeholder: t.passwordPlaceholder, autoComplete: registering ? "new-password" : "current-password", maxLength: 72 })}
            {registering ? field("password_confirmation", { type: "password", placeholder: t.confirmPlaceholder, autoComplete: "new-password", maxLength: 72 })
                : <label className="yt-auth-remember"><input type="checkbox" name="remember" checked={form.remember} onChange={change} disabled={submitting || googleBusy} />{t.remember}</label>}
            {!registering && <p className="yt-auth-switch"><Link to="/forgot-password">{language === "ar" ? "نسيت كلمة المرور؟" : "Forgot password?"}</Link></p>}
            {message && <p className="yt-auth-error" role="alert">{message}</p>}
            <button type="submit" className="yt-auth-submit" disabled={submitting || googleBusy}>{submitting ? t.working : registering ? t.create : t.signIn}<Arrow size={19} aria-hidden="true" /></button>
        </form>
        <GoogleAuthButton language={language} destination={destination} explore={explore} result={googleResult} disabled={submitting} onBusyChange={setGoogleBusy} />
        <p className="yt-auth-switch">{registering ? t.existing : t.newUser}{" "}
            {submitting ? <span>{registering ? t.signIn : t.registerLink}</span> : <Link to={customerAuthPath(registering ? "login" : "register", destination, explore)} replace>
                {registering ? t.signIn : t.registerLink}</Link>}
        </p>
    </>;
}

export default function CustomerAuthPage({ mode = "login" }) {
    const registering = mode === "register";
    const [language, setLanguage] = useState(() => localStorage.getItem("yt-language") === "ar" ? "ar" : "en");
    const [params] = useSearchParams();
    const googleResult = params.get("google");
    const location = useLocation();
    const { user, loading, sessionError, logout } = useAuth();
    const [signingOut, setSigningOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const ar = language === "ar";
    const t = words[language];
    const destination = safeCustomerReturn(params.get("returnTo"));
    const explore = safeExploreContext(params.get("explore"));
    const BackArrow = ar ? ArrowRight : ArrowLeft;

    useEffect(() => {
        const doc = document.documentElement;
        const oldLang = doc.lang;
        const oldDir = doc.dir;
        const oldTitle = document.title;
        doc.lang = language;
        doc.dir = ar ? "rtl" : "ltr";
        document.title = `${registering ? t.registerTitle : t.loginTitle} | Ylla Tasha`;
        window.scrollTo(0, 0);
        return () => { doc.lang = oldLang; doc.dir = oldDir; document.title = oldTitle; };
    }, [language, ar, registering, t]);

    function changeLanguage() {
        const next = ar ? "en" : "ar";
        localStorage.setItem("yt-language", next);
        setLanguage(next);
    }

    async function signOut() {
        setSigningOut(true); setLogoutError("");
        try { await logout(); }
        catch (error) { setLogoutError(customerRequestError(error, false, language)); }
        finally { setSigningOut(false); }
    }

    if (!loading && canAccessPortal(user, "customer")) {
        return <Navigate to={destination} state={{ returnTo: explore }} replace />;
    }

    const portal = getUserPortal(user);
    return <main className="yt-customer-auth" lang={language} dir={ar ? "rtl" : "ltr"}>
        <a className="yt-auth-skip" href="#customer-auth-card">{ar ? "انتقل إلى تسجيل الدخول" : "Skip to authentication"}</a>
        <header className="yt-auth-header">
            <Link to="/" aria-label={ar ? "يلّا طشة الرئيسية" : "Ylla Tasha home"}><img className="yt-auth-logo" src="/images/brand/logo-horizontal.png" alt="Ylla Tasha" /></Link>
            <div className="yt-auth-header-actions">
                <Link to={destination} state={{ returnTo: explore }} className="yt-auth-back"><BackArrow size={17} aria-hidden="true" /><span>{destination.startsWith("/experiences/") ? t.backExperience : ar ? "العودة" : "Back"}</span></Link>
                <button type="button" className="yt-auth-language" onClick={changeLanguage} lang={ar ? "en" : "ar"}>{ar ? "English" : "العربية"}</button>
            </div>
        </header>
        <div className="yt-auth-main">
            <section className="yt-auth-story">
                <span><MapPin size={18} aria-hidden="true" />{t.place}</span>
                <h1>{t.tagline}</h1>
            </section>
            <section id="customer-auth-card" tabIndex={-1} className="yt-auth-card" aria-labelledby="customer-auth-title">
                {loading ? <h2 id="customer-auth-title" role="status">{t.loading}</h2>
                    : sessionError ? <><h2 id="customer-auth-title">{t.failedSession}</h2><button className="yt-auth-submit" type="button" onClick={() => window.location.reload()}>{t.retry}</button></>
                    : portal ? <>
                        <h2 id="customer-auth-title">{t.sessionTitle}</h2>
                        <p className="yt-auth-subtitle">{t.sessionText}</p>
                        {logoutError && <p className="yt-auth-error" role="alert">{logoutError}</p>}
                        <button type="button" className="yt-auth-submit" disabled={signingOut} onClick={signOut}>{t.signOut}<LogOut size={18} /></button>
                        <p className="yt-auth-switch"><Link to={`/${portal}/dashboard`}>{t.dashboard}</Link></p>
                    </> : googleResult === "complete" ? <GoogleAuthCompletion language={language} destination={destination} explore={explore} /> : <CustomerAuthForm key={mode} registering={registering} language={language} t={t} destination={destination}
                        explore={explore} initialEmail={location.state?.email} accountCreated={location.state?.accountCreated === true} googleResult={googleResult} />}
            </section>
        </div>
        <footer className="yt-auth-footer">© 2026 Ylla Tasha</footer>
    </main>;
}
