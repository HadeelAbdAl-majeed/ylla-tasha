const record = value => value && typeof value === "object" && !Array.isArray(value) ? value : {};
export const statisticKeys = ["total_users", "total_businesses", "total_services", "total_bookings"];
export const queueItems = [
    { key: "verification_requests", path: "/admin/verifications", en: "Pending verifications", ar: "طلبات التوثيق المعلقة" },
    { key: "withdrawals", path: "/admin/withdrawals", en: "Pending withdrawals", ar: "طلبات السحب المعلقة" },
    { key: "reports", path: "/admin/reports", en: "Open reports", ar: "البلاغات المفتوحة" },
];
export function safeCount(value) {
    if (typeof value !== "number" && typeof value !== "string") return null;
    if (typeof value === "string" && !/^\d+$/.test(value)) return null;
    const count = Number(value);
    return Number.isSafeInteger(count) && count >= 0 ? count : null;
}
export function normalizeAdminDashboard(payload) {
    const source = record(payload);
    const statistics = Object.fromEntries(statisticKeys.map(key => [key, safeCount(record(source.statistics)[key])]));
    const queue = Object.fromEntries(queueItems.map(({ key }) => [key, safeCount(record(source.action_queue)[key])]));
    const status = Object.fromEntries(Object.entries(record(source.booking_status)).filter(([,value]) => safeCount(value) !== null).map(([key,value]) => [key,safeCount(value)]));
    const activity = (Array.isArray(source.booking_activity) ? source.booking_activity : [])
        .filter(item => item && typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && safeCount(item.total) !== null)
        .map(item => ({ date: item.date, label: typeof item.label === "string" ? item.label : item.date, total: safeCount(item.total) }));
    const bookings = (Array.isArray(source.recent_bookings) ? source.recent_bookings : [])
        .filter(item => item && typeof item === "object" && (typeof item.booking_number === "string" || Number.isSafeInteger(item.id)));
    return { statistics, action_queue: queue, booking_status: status, booking_activity: activity, recent_bookings: bookings };
}
export function adminLanguage(value) { return value === "ar" ? "ar" : "en"; }
