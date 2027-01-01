import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import api from "../../services/api";
import ProfileAvatar from "../../components/public/layout/ProfileAvatar";
import ContactPasswordField from "../../components/public/settings/ContactPasswordField";
import { emptyContactPasswords, isContactChange, validContactPassword, contactPasswordError } from "../../utils/contactPasswordRules.mjs";
import { safeAvatarPath, validAvatarFile } from "../../utils/ownerProfileRules.mjs";
import "../../styles/public/pages/customer-settings.css";

const root = "/api/customer/profile";
const sections = [["personal","Personal details","المعلومات الشخصية"],["contact","Contact details","معلومات الاتصال"],["security","Security","الأمان"],["preferences","Preferences","التفضيلات"],["privacy","Privacy","الخصوصية"]];
export default function CustomerSettings({ ar }) {
    const t = (en, arabic) => ar ? arabic : en;
    const { refreshProfile, syncProfileAvatar } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [tab, setTab] = useState("personal");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const [retry, setRetry] = useState(0);
    const [contactPasswords, setContactPasswords] = useState(emptyContactPasswords);
    const [contactError, setContactError] = useState(null);
    const [contactRevision, setContactRevision] = useState(0);
    const lock = useRef(false);
    useEffect(() => {
        const controller = new AbortController();
        api.get(root, { signal: controller.signal }).then(r => {
            if (controller.signal.aborted) return;
            setProfile(r.data.data);
            syncProfileAvatar(r.data.data);
        }).catch(() => {
            if (!controller.signal.aborted) setProfile(false);
        });
        return () => controller.abort();
    }, [retry, syncProfileAvatar]);
    function clearContactPasswords() {
        setContactPasswords(emptyContactPasswords());
        setContactRevision(value => value + 1);
    }
    function changeContactPassword(suffix, value) {
        setContactPasswords(previous => ({ ...previous, [suffix]: value }));
        setContactError(null);
        setNotice(null);
    }
    async function submit(event, method, suffix, fields, deleting = false) {
        event.preventDefault();
        if (lock.current) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        const payload = fields === null ? data : Object.fromEntries(fields.map(k => [k, data.get(k)]));
        const contactChange = isContactChange(suffix);
        if (contactChange) {
            // Only this explicitly entered confirmation is sent, not FormData autofill.
            payload.current_password = contactPasswords[suffix];
            setContactError(null);
            if (!validContactPassword(payload.current_password)) {
                setContactError({ suffix, message: t("Enter your current password (up to 72 UTF-8 bytes).","أدخل كلمة المرور الحالية (بحد أقصى 72 بايت).") });
                return;
            }
        }
        if (fields?.includes("confirm_delete")) payload.confirm_delete = data.has("confirm_delete");
        if (fields?.includes("date_of_birth")) payload.date_of_birth ||= null;
        if (fields?.includes("password") && (new TextEncoder().encode(payload.password).length > 72 || payload.password !== payload.password_confirmation)) {
            setNotice([false,t("Passwords must match and fit within 72 UTF-8 bytes.","يجب تطابق كلمتي المرور وألا تتجاوزا 72 بايت.")]); return;
        }
        const avatarAction = suffix === "/avatar";
        if (avatarAction && method === "post" && !validAvatarFile(data.get("avatar"))) {
            setNotice([false,t("Choose a JPG, PNG or WebP image up to 2 MB.","اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 2 ميغابايت.")]); return;
        }
        lock.current = true; setBusy(true); setNotice(null);
        try {
            await api.get("/sanctum/csrf-cookie");
            const response = await api.request({ method, url: suffix === "/account" ? "/api/customer/account" : root + suffix, data: payload });
            if (deleting) { await refreshProfile(); navigate("/", { replace: true }); return; }
            if (avatarAction) {
                const saved = response.data?.data;
                if (response.data?.success !== true || !saved || String(saved.id)!==String(profile.id)
                    || (method === "post" ? !safeAvatarPath(saved.avatar) : saved.avatar !== null)) {
                    throw new Error("Unable to verify saved avatar");
                }
                setProfile(saved);
                syncProfileAvatar(saved);
                form.reset();
                setNotice([true,method === "post" ? t("Profile photo updated.","تم تحديث الصورة الشخصية.") : t("Profile photo removed.","تم حذف الصورة الشخصية.")]);
                return;
            }
            if (response.data.data) setProfile(response.data.data);
            form.reset();
            setNotice([true,t("Changes saved.","تم حفظ التغييرات.")]);
            try { await refreshProfile(); } catch { setNotice([true,t("Saved. Refresh the page to update your session.","تم الحفظ. حدّث الصفحة لتحديث الجلسة.")]); }
        } catch (error) {
            const status = error.response?.status;
            if (contactChange && contactPasswordError(error.response)) {
                setContactError({ suffix, message: t("The current password is incorrect. Please try again.","كلمة المرور الحالية غير صحيحة. حاول مرة أخرى.") });
                return;
            }
            setNotice([false, status === 409 ? t("Resolve active bookings, businesses, payments or outings before deleting your account.","عالج الحجوزات والأعمال والمدفوعات والطلعات النشطة قبل حذف الحساب.") : status === 422 ? (avatarAction ? t("Choose a valid JPG, PNG or WebP image up to 2 MB and 4096 × 4096 pixels.","اختر صورة JPG أو PNG أو WebP صالحة بحجم 2 ميغابايت وأبعاد 4096 × 4096 كحد أقصى.") : t("Check the entered details and current password.","تحقق من البيانات المدخلة وكلمة المرور الحالية.")) : status === 429 ? t("Too many attempts. Try again later.","محاولات كثيرة. حاول لاحقاً.") : t("Unable to confirm the request. Refresh before retrying.","تعذر تأكيد الطلب. حدّث الصفحة قبل إعادة المحاولة.")]);
        } finally {
            if (contactChange) clearContactPasswords();
            lock.current = false;
            setBusy(false);
        }
    }
    const password = () => <label>{t("Current password","كلمة المرور الحالية")}<input name="current_password" type="password" autoComplete="current-password" required maxLength={72}/></label>;
    const save = (disabled = false) => <button className="yt-account-button" disabled={busy || disabled}>{t("Save changes","حفظ التغييرات")}</button>;
    if (profile === null) return <p role="status">{t("Loading profile…","جاري تحميل الحساب…")}</p>;
    if (!profile) return <button onClick={() => {setProfile(null);setRetry(v=>v+1);}}>{t("Retry loading profile","إعادة تحميل الحساب")}</button>;
    const avatar = safeAvatarPath(profile.avatar);
    return <section className="yt-settings">
        <header className="yt-account-welcome">
            <div>
                <h1>{t("Account settings","إعدادات الحساب")}</h1>
                <p>{t("Manage your profile, security and preferences.","إدارة معلوماتك الشخصية وأمان حسابك وتفضيلاتك.")}</p>
            </div>
        </header>
        <nav aria-label={t("Settings sections","أقسام الإعدادات")}>{sections.map(([id,en,a])=><button type="button" key={id} disabled={busy} aria-pressed={tab===id} onClick={()=>{setTab(id);setNotice(null);setContactError(null);clearContactPasswords();}}>{t(en,a)}</button>)}</nav>
        {notice && <p role={notice[0]?"status":"alert"} className={notice[0]?"yt-settings-ok":"yt-settings-error"}>{notice[1]}</p>}
        <fieldset disabled={busy} key={`${tab}:${profile.updated_at}:${profile.avatar}:${profile.email}:${profile.phone}:${profile.preferred_language}`}>
        {tab === "personal" && <><h2>{t("Personal details","المعلومات الشخصية")}</h2><ProfileAvatar user={profile} variant="settings" label={t("Profile photo","الصورة الشخصية")}/>
        <form onSubmit={e=>submit(e,"post","/avatar",null)}><label>{t("Profile photo (JPG, PNG, WebP, max 2 MB)","الصورة الشخصية (حتى 2 ميغابايت)")}<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required/></label><button className="yt-account-button">{t("Upload photo","رفع الصورة")}</button></form>
        {avatar && <form onSubmit={e=>submit(e,"delete","/avatar",[])}><button className="yt-account-button outline">{t("Remove photo","حذف الصورة")}</button></form>}
        <form onSubmit={e=>submit(e,"patch","",["first_name","last_name","date_of_birth","bio"])}><label>{t("First name","الاسم الأول")}<input name="first_name" defaultValue={profile.first_name} required maxLength={100}/></label><label>{t("Last name","اسم العائلة")}<input name="last_name" defaultValue={profile.last_name} required maxLength={100}/></label><label>{t("Date of birth","تاريخ الميلاد")}<input type="date" name="date_of_birth" defaultValue={profile.date_of_birth?.slice(0,10)||""}/></label><label>{t("Bio","نبذة شخصية")}<textarea name="bio" maxLength={1000} defaultValue={profile.bio||""}/></label>{save()}</form></>}
        {tab === "contact" && <>
            <h2>{t("Contact details","معلومات الاتصال")}</h2>
            <form autoComplete="off" onSubmit={e=>submit(e,"patch","/email",["email","current_password"])}>
                <label>{t("Email","البريد الإلكتروني")}<input name="email" type="email" required maxLength={255} defaultValue={profile.email}/></label>
                <p>{profile.email_verified_at?t("Verified","موثق"):t("Not verified","غير موثق")}. {t("Changing email resets verification.","تغيير البريد يلغي التوثيق السابق.")}</p>
                <ContactPasswordField key={"email-"+contactRevision} name="contact_email_confirmation" ar={ar}
                    value={contactPasswords["/email"]} onChange={value=>changeContactPassword("/email",value)}
                    error={contactError?.suffix==="/email" ? contactError.message : ""}/>
                {save(!validContactPassword(contactPasswords["/email"]))}
            </form>
            <form autoComplete="off" onSubmit={e=>submit(e,"patch","/phone",["phone","current_password"])}>
                <label>{t("Phone","الهاتف")}<input name="phone" type="tel" required pattern="[+]?[0-9]{7,15}" defaultValue={profile.phone||""}/></label>
                <p>{profile.phone_verified_at?t("Verified","موثق"):t("Not verified","غير موثق")}</p>
                <ContactPasswordField key={"phone-"+contactRevision} name="contact_phone_confirmation" ar={ar}
                    value={contactPasswords["/phone"]} onChange={value=>changeContactPassword("/phone",value)}
                    error={contactError?.suffix==="/phone" ? contactError.message : ""}/>
                {save(!validContactPassword(contactPasswords["/phone"]))}
            </form>
        </>}
        {tab === "security" && <form onSubmit={e=>submit(e,"put","/password",["current_password","password","password_confirmation"])}><h2>{t("Change password","تغيير كلمة المرور")}</h2><p>{t("Other sessions and tokens will be revoked.","سيتم إلغاء الجلسات والرموز الأخرى.")}</p>{password()}<label>{t("New password","كلمة المرور الجديدة")}<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required/></label><label>{t("Confirm password","تأكيد كلمة المرور")}<input name="password_confirmation" type="password" autoComplete="new-password" required/></label>{save()}</form>}
        {tab === "preferences" && <form onSubmit={e=>submit(e,"patch","",["preferred_language"])}><h2>{t("Preferred language","اللغة المفضلة")}</h2><label>{t("Account language preference","تفضيل لغة الحساب")}<select name="preferred_language" defaultValue={profile.preferred_language||"en"}><option value="en">English</option><option value="ar">العربية</option></select></label><p>{t("Use the header language switch to change the current interface.","استخدم زر اللغة في الأعلى لتغيير لغة الواجهة الحالية.")}</p>{save()}</form>}
        {tab === "privacy" && <form onSubmit={e=>submit(e,"delete","/account",["current_password","confirm_delete"],true)}><h2>{t("Delete account","حذف الحساب")}</h2><p>{t("This disables your account. Historical records may be retained. Active obligations can prevent deletion.","يؤدي ذلك إلى تعطيل حسابك. قد تبقى السجلات السابقة، وقد تمنع الالتزامات النشطة الحذف.")}</p>{password()}<label className="yt-settings-check"><input name="confirm_delete" type="checkbox" required/>{t("I confirm account deletion.","أؤكد حذف الحساب.")}</label><button className="yt-account-button danger" disabled={busy}>{t("Delete my account","حذف حسابي")}</button></form>}
        </fieldset></section>;
}
