import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { UserRound, ShieldCheck, Camera, Mail, Lock, Globe, RotateCcw } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import api from "../../services/api";
import { getOwnerProfile, saveOwnerProfile } from "../../services/ownerProfileService";
import { profileSections, safeAvatarPath, validateProfileAction, validAvatarFile } from "../../utils/ownerProfileRules.mjs";
import "../../styles/legacy/admin/owner-profile.css";

const sectionLabels = {
    personal: ["Personal details", "المعلومات الشخصية"],
    contact: ["Contact details", "معلومات الاتصال"],
    security: ["Security", "الأمان"],
    preferences: ["Preferences", "التفضيلات"],
};

const validationMessages = {
    invalid: ["Invalid request.", "الطلب غير صالح."],
    name: ["Enter both names, up to 100 characters each.", "أدخل الاسم الأول والعائلة، حتى 100 حرف لكل اسم."],
    date: ["Enter a valid date of birth.", "أدخل تاريخ ميلاد صالحاً."],
    bio: ["The bio must not exceed 1000 characters.", "يجب ألا تتجاوز النبذة 1000 حرف."],
    currentPassword: ["Enter your current password (up to 72 UTF-8 bytes).", "أدخل كلمة المرور الحالية (حتى 72 بايت)."],
    email: ["Enter a valid email address.", "أدخل بريداً إلكترونياً صالحاً."],
    phone: ["Enter 7–15 digits with an optional leading +.", "أدخل 7–15 رقماً مع إمكانية وضع + في البداية."],
    passwordLength: ["Use at least 8 characters and at most 72 UTF-8 bytes.", "استخدم 8 أحرف على الأقل و72 بايت كحد أقصى."],
    passwordMatch: ["The new passwords must match.", "يجب تطابق كلمتي المرور الجديدتين."],
    passwordDifferent: ["Choose a different new password.", "اختر كلمة مرور جديدة مختلفة."],
    language: ["Choose English or Arabic.", "اختر العربية أو الإنجليزية."],
    avatar: ["Choose a JPG, PNG or WebP image up to 2 MB.", "اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 2 ميغابايت."],
};

function PasswordField({ label, name = "current_password", autoComplete = "current-password" }) {
    return <label className="yt-owner-profile-field">{label}
        <input className="form-control" name={name} type="password" autoComplete={autoComplete}
            required maxLength={72} minLength={name === "password" ? 8 : undefined} />
    </label>;
}

function Field({ label, children }) {
    return <label className="yt-owner-profile-field">{label}{children}</label>;
}

function SaveButton({ busy, t, label }) {
    return <button type="submit" className="management-primary-btn align-self-start"
        disabled={busy}>{busy ? t("Saving…", "جارٍ الحفظ…") : label || t("Save changes", "حفظ التغييرات")}</button>;
}

export default function OwnerProfile() {
    const { user, refreshProfile } = useAuth();
    const { language, ar, setLanguage } = useOwnerLanguage();
    const t = (en, arabic) => ar ? arabic : en;
    const [profile, setProfile] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [version, setVersion] = useState(0);
    const [formVersion, setFormVersion] = useState(0);
    const [section, setSection] = useState("personal");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const [imageFailed, setImageFailed] = useState(false);
    const lock = useRef(false);
    const ownerId = user?.id;

    useEffect(() => {
        const controller = new AbortController();
        getOwnerProfile(controller.signal).then(data => {
            if (controller.signal.aborted) return;
            if (String(data.id) !== String(ownerId)) { setLoadError(true); setProfile(null); return; }
            setProfile(data);
            setLoadError(false);
            setImageFailed(false);
        }).catch(() => {
            if (!controller.signal.aborted) { setLoadError(true); setProfile(null); }
        });
        return () => controller.abort();
    }, [ownerId, version]);

    function reload() {
        setProfile(null); setLoadError(false); setNotice(null);
        setVersion(value => value + 1);
    }

    function switchLanguage(next) {
        setLanguage(next);
    }

    async function submit(event, action) {
        event.preventDefault();
        if (lock.current || busy || !profile || String(profile.id) !== String(ownerId)) return;
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        const error = action === "avatar" ? validAvatarFile(values.avatar) ? "" : "avatar" : validateProfileAction(action, values);
        if (error) {
            setNotice({ ok: false, text: validationMessages[error] ?? validationMessages.invalid });
            return;
        }
        lock.current = true;
        setBusy(true);
        setNotice(null);
        try {
            const updated = await saveOwnerProfile(action, values);
            if (updated && String(updated.id) === String(ownerId)) {
                setProfile(updated);
                setImageFailed(false);
            }
            if (action === "preferences") switchLanguage(values.preferred_language);
            setFormVersion(value => value + 1);
            setNotice({ ok: true, text: ["Changes saved.", "تم حفظ التغييرات."] });
            try {
                await refreshProfile();
                if (!updated) {
                    const fresh = await getOwnerProfile();
                    if (String(fresh.id) === String(ownerId)) setProfile(fresh);
                }
            } catch {
                setNotice({ ok: true, text: ["Saved. Refresh the page to update your session.", "تم الحفظ. حدّث الصفحة لتحديث الجلسة."] });
            }
        } catch (requestError) {
            const status = requestError.response?.status;
            const message = status === 422 ? ["Check your details and current password. The email or phone may already be in use.", "تحقق من البيانات وكلمة المرور الحالية. قد يكون البريد أو الهاتف مستخدماً بالفعل."]
                : status === 429 ? ["Too many attempts. Try again later.", "محاولات كثيرة. حاول لاحقاً."]
                : status === 401 || status === 403 ? ["Your session or owner access is no longer valid. Refresh before continuing.", "الجلسة أو صلاحية المالك غير صالحة. حدّث الصفحة قبل المتابعة."]
                : ["The request could not be confirmed. Refresh before retrying.", "تعذر تأكيد الطلب. حدّث الصفحة قبل إعادة المحاولة."];
            setNotice({ ok: false, text: message });
        } finally {
            for (const field of form.querySelectorAll('input[type="password"]')) field.value = "";
            lock.current = false;
            setBusy(false);
        }
    }

    const visible = profile && String(profile.id) === String(ownerId);
    const avatarPath = safeAvatarPath(profile?.avatar);
    const avatarUrl = avatarPath ? (api.defaults.baseURL || "").replace(/\/$/, "") + "/storage/" + avatarPath : null;
    return <div className="management-page yt-owner-profile" lang={language} dir={ar ? "rtl" : "ltr"}>
        <header className="management-header">
            <div><h1>{t("Profile & settings", "الملف الشخصي والإعدادات")}</h1>
                <p>{t("Manage the account you use for both Ylla Tasha and your businesses.", "أدر حسابك المشترك بين يلا طشة وإدارة منشآتك.")}</p></div>
            <button type="button" className="management-secondary-btn" disabled={busy}
                onClick={() => switchLanguage(ar ? "en" : "ar")}>{ar ? "English" : "العربية"}</button>
        </header>
        {loadError ? <div className="alert alert-danger" role="alert">{t("Unable to load your owner profile.", "تعذر تحميل ملف المالك.")}
            <button type="button" className="management-secondary-btn ms-2" onClick={reload}><RotateCcw size={15}/>{t("Retry", "إعادة المحاولة")}</button></div>
            : !visible ? <p role="status">{t("Loading profile…", "جارٍ تحميل الملف…")}</p> : <>
            <section className="management-card p-3 mb-4 yt-owner-profile-summary">
                <div className="yt-owner-profile-avatar">
                    {avatarUrl && !imageFailed ? <img src={avatarUrl} alt={t("Profile photo", "الصورة الشخصية")} onError={() => setImageFailed(true)}/>
                        : <UserRound size={32} aria-hidden="true"/>}
                </div>
                <div className="yt-owner-profile-identity">
                    <h2>{profile.first_name} {profile.last_name}</h2>
                    <p className="text-muted mb-1" dir="ltr">{profile.email}</p>
                    <span className="badge text-bg-success"><ShieldCheck size={14} aria-hidden="true"/> {t("Approved owner", "مالك معتمد")}</span>
                </div>
                <button type="button" className="management-secondary-btn ms-auto" onClick={reload} disabled={busy}><RotateCcw size={15}/>{t("Refresh", "تحديث")}</button>
            </section>
            <nav className="yt-owner-profile-tabs" aria-label={t("Profile settings sections", "أقسام الإعدادات")}>
                {profileSections.map(key => <button key={key} type="button" className={section === key ? "management-primary-btn" : "management-secondary-btn"}
                    aria-pressed={section === key} disabled={busy} onClick={() => { setSection(key); setNotice(null); }}>
                    {t(...sectionLabels[key])}</button>)}
            </nav>
            {notice && <div className={notice.ok ? "alert alert-success" : "alert alert-danger"} role={notice.ok ? "status" : "alert"}>{t(...notice.text)}</div>}
            <fieldset disabled={busy} key={formVersion} className="yt-owner-profile-grid">
                {section === "personal" && <>
                    <section className="management-card p-3 p-md-4">
                        <h2><UserRound size={18}/>{t("Personal details", "المعلومات الشخصية")}</h2>
                        <form className="yt-owner-profile-form" onSubmit={event => submit(event, "personal")}>
                            <div className="row g-3">
                                <div className="col-sm-6"><Field label={t("First name", "الاسم الأول")}><input className="form-control" name="first_name" defaultValue={profile.first_name} maxLength={100} required autoComplete="given-name"/></Field></div>
                                <div className="col-sm-6"><Field label={t("Last name", "اسم العائلة")}><input className="form-control" name="last_name" defaultValue={profile.last_name} maxLength={100} required autoComplete="family-name"/></Field></div>
                            </div>
                            <Field label={t("Date of birth", "تاريخ الميلاد")}><input className="form-control" type="date" name="date_of_birth" defaultValue={profile.date_of_birth?.slice(0, 10) || ""}/></Field>
                            <Field label={t("Bio", "نبذة شخصية")}><textarea className="form-control" name="bio" defaultValue={profile.bio || ""} maxLength={1000} rows={4}/></Field>
                            <SaveButton busy={busy} t={t}/>
                        </form>
                    </section>
                    <section className="management-card p-3 p-md-4">
                        <h2><Camera size={18}/>{t("Profile photo", "الصورة الشخصية")}</h2>
                        <p className="text-muted small">{t("JPG, PNG or WebP. Up to 2 MB and 4096 × 4096 pixels.", "JPG أو PNG أو WebP. حتى 2 ميغابايت و4096 × 4096 بكسل.")}</p>
                        <form className="yt-owner-profile-form" onSubmit={event => submit(event, "avatar")}>
                            <Field label={t("Choose image", "اختر صورة")}><input className="form-control" name="avatar" type="file" accept="image/jpeg,image/png,image/webp" required/></Field>
                            <SaveButton t={t} busy={busy} label={t("Upload photo", "رفع الصورة")}/>
                        </form>
                        {avatarPath && <form className="mt-3" onSubmit={event => submit(event, "removeAvatar")}><button type="submit" className="management-secondary-btn" disabled={busy}>{t("Remove photo", "حذف الصورة")}</button></form>}
                    </section>
                </>}
                {section === "contact" && <>
                    <section className="management-card p-3 p-md-4">
                        <h2><Mail size={18}/>{t("Email address", "البريد الإلكتروني")}</h2>
                        <p><span className={profile.email_verified_at ? "badge text-bg-success" : "badge text-bg-secondary"}>{profile.email_verified_at ? t("Verified", "موثق") : t("Not verified", "غير موثق")}</span></p>
                        <p className="small text-muted">{t("Changing your email affects both logins and resets email verification.", "تغيير البريد يؤثر على تسجيل الدخول في الجانبين ويلغي توثيق البريد السابق.")}</p>
                        <form className="yt-owner-profile-form" onSubmit={event => submit(event, "email")}>
                            <Field label={t("Email", "البريد الإلكتروني")}><input className="form-control" type="email" name="email" dir="ltr" defaultValue={profile.email} required maxLength={255} autoComplete="email"/></Field>
                            <PasswordField label={t("Current password", "كلمة المرور الحالية")}/>
                            <SaveButton busy={busy} t={t}/>
                        </form>
                    </section>
                    <section className="management-card p-3 p-md-4">
                        <h2>{t("Phone number", "رقم الهاتف")}</h2>
                        <p><span className={profile.phone_verified_at ? "badge text-bg-success" : "badge text-bg-secondary"}>{profile.phone_verified_at ? t("Verified", "موثق") : t("Not verified", "غير موثق")}</span></p>
                        <p className="small text-muted">{t("Changing your number resets phone verification.", "تغيير الرقم يلغي توثيق الهاتف السابق.")}</p>
                        <form className="yt-owner-profile-form" onSubmit={event => submit(event, "phone")}>
                            <Field label={t("Phone", "الهاتف")}><input className="form-control" type="tel" name="phone" dir="ltr" defaultValue={profile.phone || ""} required maxLength={16} autoComplete="tel"/></Field>
                            <PasswordField label={t("Current password", "كلمة المرور الحالية")}/>
                            <SaveButton busy={busy} t={t}/>
                        </form>
                    </section>
                </>}
                {section === "security" && <section className="management-card p-3 p-md-4">
                    <h2><Lock size={18}/>{t("Change password", "تغيير كلمة المرور")}</h2>
                    <p className="text-muted small">{t("Your password is shared by both portals. Other database sessions and access tokens are revoked after a successful change.", "كلمة المرور مشتركة بين الجانبين. تُلغى جلسات قاعدة البيانات الأخرى ورموز الوصول بعد التغيير الناجح.")}</p>
                    <form className="yt-owner-profile-form" onSubmit={event => submit(event, "password")}>
                        <PasswordField label={t("Current password", "كلمة المرور الحالية")}/>
                        <PasswordField label={t("New password", "كلمة المرور الجديدة")} name="password" autoComplete="new-password"/>
                        <PasswordField label={t("Confirm password", "تأكيد كلمة المرور")} name="password_confirmation" autoComplete="new-password"/>
                        <p className="small text-muted mb-0">{t("At least 8 characters and no more than 72 UTF-8 bytes.", "8 أحرف على الأقل و72 بايت كحد أقصى.")}</p>
                        <SaveButton busy={busy} t={t}/>
                    </form>
                </section>}
                {section === "preferences" && <section className="management-card p-3 p-md-4">
                    <h2><Globe size={18}/>{t("Preferred language", "اللغة المفضلة")}</h2>
                    <form className="yt-owner-profile-form" onSubmit={event => submit(event, "preferences")}>
                        <Field label={t("Account language preference", "تفضيل لغة الحساب")}><select name="preferred_language" className="form-select" defaultValue={profile.preferred_language === "ar" ? "ar" : "en"}>
                            <option value="en">English</option><option value="ar">العربية</option></select></Field>
                        <p className="small text-muted mb-0">{t("Saving stores your account preference and changes this page and the public site language on this device.", "يحفظ تفضيل الحساب ويغير لغة هذه الصفحة والموقع العام على هذا الجهاز.")}</p>
                        <SaveButton busy={busy} t={t}/>
                    </form>
                </section>}
            </fieldset>
            <section className="management-card p-3 mt-4 yt-owner-profile-links">
                <div><h2>{t("Shared account", "الحساب المشترك")}</h2><p className="text-muted mb-0">{t("Manage business-specific information in My Businesses. Account deletion and privacy are available in customer account settings, subject to existing obligations.", "أدر معلومات المنشأة من قسم أعمالي. تتوفر الخصوصية وحذف الحساب في إعدادات حساب المستخدم وفق الالتزامات القائمة.")}</p></div>
                <Link className="management-secondary-btn" to="/owner/businesses">{t("My businesses", "أعمالي")}</Link>
                <Link className="management-secondary-btn" to="/account/settings">{t("Customer account settings", "إعدادات حساب المستخدم")}</Link>
            </section>
        </>}
    </div>;
}
