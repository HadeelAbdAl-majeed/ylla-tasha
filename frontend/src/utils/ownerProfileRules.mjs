export const profileSections = Object.freeze(["personal", "contact", "security", "preferences"]);
export const profileActions = Object.freeze({
    personal: { method: "patch", path: "", fields: ["first_name", "last_name", "date_of_birth", "bio"] },
    email: { method: "patch", path: "/email", fields: ["email", "current_password"] },
    phone: { method: "patch", path: "/phone", fields: ["phone", "current_password"] },
    password: { method: "put", path: "/password", fields: ["current_password", "password", "password_confirmation"] },
    preferences: { method: "patch", path: "", fields: ["preferred_language"] },
    avatar: { method: "post", path: "/avatar", fields: [] },
    removeAvatar: { method: "delete", path: "/avatar", fields: [] },
});

export function isOwnerProfile(data) {
    return !!data && /^[1-9]\d*$/.test(String(data.id)) && data.role === "customer"
        && data.status === "active" && data.owner_status === "approved";
}

export function safeAvatarPath(value) {
    return typeof value === "string" && /^avatars\/[A-Za-z0-9]{40}\.(jpg|jpeg|png|webp)$/.test(value)
        ? value : null;
}

export function normalizeProfilePhone(value) {
    return String(value ?? "").trim()
        .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
        .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));
}

export function validCalendarDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const bytes = value => new TextEncoder().encode(value).length;
const count = value => Array.from(value).length;
const str = value => typeof value === "string" ? value : "";

export function validateProfileAction(action, input) {
    if (!Object.hasOwn(profileActions, action)) return "invalid";
    if (action === "personal") {
        const first = str(input.first_name).trim(), last = str(input.last_name).trim();
        if (!first || !last || count(first) > 100 || count(last) > 100) return "name";
        if (input.date_of_birth && !validCalendarDate(str(input.date_of_birth))) return "date";
        if (count(str(input.bio)) > 1000) return "bio";
    }
    if (["email", "phone", "password"].includes(action)) {
        if (!str(input.current_password) || bytes(str(input.current_password)) > 72) return "currentPassword";
    }
    if (action === "email" && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(input.email).trim()) || count(str(input.email).trim()) > 255)) return "email";
    if (action === "phone" && !/^\+?[0-9]{7,15}$/.test(normalizeProfilePhone(input.phone))) return "phone";
    if (action === "password") {
        const password = str(input.password);
        if (count(password) < 8 || bytes(password) > 72) return "passwordLength";
        if (password !== input.password_confirmation) return "passwordMatch";
        if (password === input.current_password) return "passwordDifferent";
    }
    if (action === "preferences" && !["en", "ar"].includes(input.preferred_language)) return "language";
    return "";
}

export function makeProfilePayload(action, input) {
    const error = validateProfileAction(action, input);
    if (error) throw new Error(error);
    const result = Object.fromEntries(profileActions[action].fields.map(key => [key, input[key]]));
    if (action === "personal") {
        result.first_name = result.first_name.trim();
        result.last_name = result.last_name.trim();
        result.bio = str(result.bio).trim() || null;
        result.date_of_birth ||= null;
    }
    if (action === "email") result.email = result.email.trim();
    if (action === "phone") result.phone = normalizeProfilePhone(result.phone);
    return result;
}

export function validAvatarFile(file) {
    return !!file && Number.isInteger(file.size) && file.size > 0 && file.size <= 2 * 1024 * 1024
        && ["image/jpeg", "image/png", "image/webp"].includes(file.type);
}
