import api from "./api";
import { isReport, reportPayload, reportStatus, reportPage, validateReportPage } from "../utils/customerReportRules.mjs";

export async function getCustomerReports(status, page, signal) {
    const params = { page: reportPage(page) };
    if (reportStatus(status) !== "all") params.status = status;
    const response = await api.get("/api/customer/reports", { params, signal });
    return validateReportPage(response.data, status);
}
export async function submitCustomerReport(type, id, reason, description) {
    const payload = reportPayload(type, id, reason, description);
    if (!payload) throw new Error("Invalid report");
    await api.get("/sanctum/csrf-cookie");
    const response = await api.post("/api/customer/reports", payload);
    const data = response.data?.data;
    if (response.data?.success !== true || !isReport(data) || data.reportable_type !== type
        || Number(data.reportable_id) !== Number(id) || data.status !== "pending")
        throw new Error("Unverified report response");
    return data;
}
