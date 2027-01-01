import { isSearchDate } from "./publicSearchRules.mjs";

const FALLBACK = "/explore";
const validId = value => /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(Number(value)) && Number(value) > 0;

export function safeCustomerReturn(value) {
    if (typeof value !== "string" || value.length > 1800 || !value.startsWith("/")
        || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return FALLBACK;
    const path = value.split(/[?#]/, 1)[0];
    if (path === "/destinations" || path === "/go-with-me") return value;
    if (/^\/(?:places|activities)(?:\/[^/]+)?$/.test(path)) return "/explore";
    if (path !== "/planner" && path !== "/" && path !== "/explore" && path !== "/account" && path !== "/account/bookings" && path !== "/account/owner-application" && path !== "/account/settings" && path !== "/account/saved" && path !== "/account/reviews" && path !== "/account/reports" && path !== "/account/payments" && path !== "/account/notifications" && path !== "/outings" && path !== "/outings/new" && path !== "/account/outings"
        && !/^\/experiences\/\d+$/.test(path) && !/^\/account\/bookings\/\d+$/.test(path) && !/^\/outings\/\d+(?:\/edit)?$/.test(path) && !/^\/account\/outings\/\d+$/.test(path)) return FALLBACK;
    if (path.startsWith("/experiences/") && !validId(path.split("/")[2])) return FALLBACK;
    if (path.startsWith("/account/bookings/") && !validId(path.split("/")[3])) return FALLBACK;
    if (/^\/(?:account\/)?outings\/\d+/.test(path) && !validId(path.split("/")[path.startsWith("/account/") ? 3 : 2])) return FALLBACK;
    return value;
}

export function safeExploreContext(value) {
    const path = safeCustomerReturn(value);
    return path === "/explore" || path.startsWith("/explore?") ? path : FALLBACK;
}

export function customerAuthPath(mode, returnTo, exploreReturn) {
    const query = new URLSearchParams({ returnTo: safeCustomerReturn(returnTo) });
    if (exploreReturn) query.set("explore", safeExploreContext(exploreReturn));
    return `/${mode === "register" ? "register" : "login"}?${query}`;
}

export function bookingResume(date, slotId, quantity) {
    const units = Number(quantity);
    if (!isSearchDate(date) || !validId(slotId) || !/^\d+$/.test(String(quantity ?? ""))
        || !Number.isSafeInteger(units) || units < 1 || units > 1000) return null;
    return { date, slotId: String(Number(slotId)), quantity: units };
}

export function customerBookingReturn(experienceId, date, slotId, quantity) {
    if (!validId(experienceId)) return FALLBACK;
    const query = new URLSearchParams();
    if (isSearchDate(date)) query.set("date", date);
    const entry = bookingResume(date, slotId, quantity);
    if (entry) {
        query.set("slot", entry.slotId);
        query.set("qty", String(entry.quantity));
    }
    return `/experiences/${Number(experienceId)}${query.size ? "?" + query : ""}`;
}

export function customerPayload(form, registering, language) {
    const email = String(form.email ?? "").trim();
    const password = String(form.password ?? "");
    if (!registering) return { email, password, remember: Boolean(form.remember) };
    return {
        first_name: String(form.first_name ?? "").trim(),
        last_name: String(form.last_name ?? "").trim(),
        email,
        phone: String(form.phone ?? "").trim(),
        password,
        password_confirmation: String(form.password_confirmation ?? ""),
        preferred_language: language === "ar" ? "ar" : "en"
    };
}

export function validateCustomer(form, registering, language) {
    const ar = language === "ar";
    const p = customerPayload(form, registering, language);
    const errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) || p.email.length > 255)
        errors.email = ar ? "أدخل بريداً إلكترونياً صالحاً." : "Enter a valid email address.";
    if (!p.password || [...p.password].length > 72)
        errors.password = ar ? "أدخل كلمة مرور صحيحة." : "Enter a valid password.";
    if (registering) {
        for (const key of ["first_name", "last_name"]) {
            if (!p[key] || [...p[key]].length > 100)
                errors[key] = ar ? "أدخل اسماً من 1 إلى 100 حرف." : "Enter a name (1–100 characters).";
        }
        if (!/^[+0-9()\s-]{7,20}$/.test(p.phone) || p.phone.replace(/\D/g, "").length < 7)
            errors.phone = ar ? "أدخل رقم هاتف صالحاً مع رمز الدولة إن لزم." : "Enter a valid phone number, with country code if needed.";
        if ([...p.password].length < 8 || new TextEncoder().encode(p.password).length > 72)
            errors.password = ar ? "كلمة المرور 8 أحرف على الأقل وبحد أقصى 72 بايت." : "Use at least 8 characters and no more than 72 UTF-8 bytes.";
        if (p.password_confirmation !== p.password || !p.password_confirmation)
            errors.password_confirmation = ar ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.";
    }
    return errors;
}

export function customerRequestError(error, registering, language) {
    const ar = language === "ar";
    const status = error?.response?.status;
    const fields = error?.response?.data?.errors;
    const limited = status === 429 || (Array.isArray(fields?.email) && fields.email.some(item => /too many/i.test(String(item))));
    if (limited) return ar ? "محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً." : "Too many attempts. Wait a moment and try again.";
    if (status === 419) return ar ? "انتهت صلاحية الجلسة. حاول مجدداً." : "Your session expired. Please try again.";
    if (status === 422) return registering
        ? ar ? "تعذر إنشاء الحساب. تحقق من الحقول، أو سجّل الدخول إن كان البريد مسجلاً." : "Unable to create your account. Check the fields, or sign in if your email is already registered."
        : ar ? "بيانات الدخول غير صحيحة أو الحساب غير متاح." : "Invalid credentials or unavailable account.";
    if ([401, 403].includes(status)) return ar ? "لا يمكن الدخول بهذا الحساب." : "This account cannot sign in here.";
    return ar ? "تعذر الاتصال. حاول مجدداً." : "Unable to complete the request. Please try again.";
}
