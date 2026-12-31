export const adminArabicLabels = Object.freeze({
    dashboard: "لوحة التحكم", users: "المستخدمون", categories: "التصنيفات",
    locations: "المواقع", businesses: "المنشآت", services: "التجارب والخدمات",
    verifications: "طلبات التحقق", bookings: "الحجوزات", finance: "المالية",
    payments: "المدفوعات", refunds: "المبالغ المستردة", settlements: "التسويات",
    withdrawals: "السحوبات", advertisements: "الإعلانات", subscriptions: "الاشتراكات",
    operations: "العمليات", availability: "التوفر", offers: "العروض",
    "ai-plans": "خطط الطشات", ledger: "السجل المالي", reviews: "التقييمات",
    reports: "البلاغات", trips: "الطلعات الجماعية",
});
export const adminArabicGroups = Object.freeze({
    overview: "نظرة عامة", catalog: "المستخدمون والكتالوج",
    operations: "العمليات", growth: "التسويق والنمو",
    finance: "المالية", trust: "الثقة والسلامة", other: "أخرى",
});
export function adminNavigationTitle(path, fallback) {
    const slug = path.split("/").filter(Boolean)[1] ?? "dashboard";
    return Object.hasOwn(adminArabicLabels, slug) ? adminArabicLabels[slug] : fallback;
}
